import test from "node:test";
import assert from "node:assert/strict";
import { VoiceActivity, voiceWav } from "../app/living-dungeon/journey/voice-activity";
import { MAX_AUDIO_BYTES, transcribe } from "../app/living-dungeon/journey/transcription.server";

// Real shipped segmentation/encoding, synthetic microphone samples, and a
// mocked provider. No physical microphone, network or saved player data.
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-only-not-a-key" };
const signature = (bytes: ArrayBuffer, offset: number, size: number) => new TextDecoder().decode(bytes.slice(offset, offset + size));
function checkWave(bytes: ArrayBuffer, duration: number) {
  const view = new DataView(bytes);
  assert.equal(signature(bytes, 0, 4), "RIFF");
  assert.equal(view.getUint32(4, true), bytes.byteLength - 8);
  assert.equal(signature(bytes, 8, 4), "WAVE");
  assert.equal(signature(bytes, 12, 4), "fmt ");
  assert.equal(view.getUint32(16, true), 16);
  assert.equal(view.getUint16(20, true), 1); // Uncompressed PCM.
  assert.equal(view.getUint16(22, true), 1); // Mono.
  assert.equal(view.getUint32(24, true), 16_000);
  assert.equal(view.getUint32(28, true), 32_000);
  assert.equal(view.getUint16(32, true), 2);
  assert.equal(view.getUint16(34, true), 16);
  assert.equal(signature(bytes, 36, 4), "data");
  assert.equal(view.getUint32(40, true), bytes.byteLength - 44);
  assert.equal((bytes.byteLength - 44) % 2, 0);
  assert.ok(Math.abs((bytes.byteLength - 44) / 32_000 - duration) <= 1 / 16_000);
  assert.ok(bytes.byteLength <= MAX_AUDIO_BYTES);
  return view;
}
function segmentedMicrophoneSamples(rate: number) {
  const activity = new VoiceActivity(rate), utterances: Float32Array[] = [];
  let starts = 0;
  // Use the real worklet's 1024-sample packet size, including a quiet lead and
  // more than the endpoint pause. This avoids test-only 1kHz capture assumptions.
  for (let start = 0; start < rate * 3.5; start += 1024) {
    const packet = Float32Array.from({ length: 1024 }, (_, i) => {
      const time = (start + i) / rate;
      return time >= 0.2 && time < 0.8 ? Math.sin(time * 2 * Math.PI * 440) * 0.12 : 0;
    });
    for (const event of activity.push(packet)) {
      if (event.kind === "start") starts++;
      if (event.kind === "utterance") utterances.push(event.samples);
      assert.notEqual(event.kind, "too-long");
    }
  }
  assert.equal(starts, 1);
  assert.equal(utterances.length, 1);
  assert.ok(utterances[0].some(value => value > 0.1));
  assert.ok(utterances[0].some(value => value < -0.1));
  return utterances[0];
}

for (const sourceRate of [44_100, 48_000, 96_000]) {
  test(`${sourceRate}Hz worklet-sized samples become a complete WAV and identical server multipart file`, async () => {
    const samples = segmentedMicrophoneSamples(sourceRate), audio = voiceWav(samples, sourceRate), encoded = await audio.arrayBuffer();
    assert.equal(audio.type, "audio/wav");
    const view = checkWave(encoded, samples.length / sourceRate);
    let minimum = 0, maximum = 0;
    for (let offset = 44; offset < encoded.byteLength; offset += 2) {
      minimum = Math.min(minimum, view.getInt16(offset, true));
      maximum = Math.max(maximum, view.getInt16(offset, true));
    }
    assert.ok(minimum < -3000 && maximum > 3000, "voiced signed PCM survives resampling");
    assert.equal(view.getInt16(encoded.byteLength - 2, true), 0, "the retained endpoint pause is complete");
    let calls = 0;
    const response = await transcribe(new Request("https://delveworn.app/api/living-dungeon/transcribe", {
      method: "POST", headers: { origin: "https://delveworn.app", "content-type": audio.type }, body: audio,
    }), {
      env, authorize: async () => "allowed", fetchImpl: async (url, options) => {
        calls++;
        assert.equal(url, "https://api.openai.com/v1/audio/transcriptions");
        assert.equal(options?.method, "POST");
        const form = options!.body as FormData, file = form.get("file") as File;
        assert.equal(file.name, "idea.wav");
        assert.equal(file.type, "audio/wav");
        assert.equal(file.size, encoded.byteLength);
        const uploaded = await file.arrayBuffer();
        assert.deepEqual(new Uint8Array(uploaded), new Uint8Array(encoded), "the server forwards every encoded sample without truncation or conversion");
        checkWave(uploaded, samples.length / sourceRate);
        return Response.json({ text: "  Ask Gary to lend me the key.  ", ignored: "No action has happened." });
      },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { text: "Ask Gary to lend me the key." });
    assert.equal(calls, 1);
  });

  test(`${sourceRate}Hz maximum supported utterance remains complete and under the upload cap`, async () => {
    const source = Float32Array.from({ length: sourceRate * 55 }, (_, i) => i % 2 ? 0.2 : -0.2);
    const bytes = await voiceWav(source, sourceRate).arrayBuffer();
    const view = checkWave(bytes, 55);
    assert.equal(bytes.byteLength, 1_760_044);
    assert.equal(view.getUint32(40, true), 1_760_000);
  });
}

test("positive and negative out-of-range microphone samples clamp to valid PCM16 without wrapping", async () => {
  const bytes = await voiceWav(Float32Array.from([2, -2, 1, -1, 0]), 16_000).arrayBuffer();
  const view = checkWave(bytes, 5 / 16_000);
  assert.deepEqual(Array.from({ length: 5 }, (_, i) => view.getInt16(44 + i * 2, true)), [32767, -32768, 32767, -32768, 0]);
});

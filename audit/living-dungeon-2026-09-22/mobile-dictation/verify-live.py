"""Authorized smoke test. Sends only generated speech, never a browser save or microphone input."""
import json
import sys
import time
import urllib.request
from pathlib import Path

base = sys.argv[1].rstrip("/")
out = Path(sys.argv[2])
evidence = {"base": base, "source": "23c4cd6", "checks": []}
for path in ["/living-dungeon", "/living-dungeon/learn", "/"]:
    with urllib.request.urlopen(base + path, timeout=40) as response:
        policy = response.headers.get("permissions-policy")
        assert response.status == 200
        assert ("microphone=(self)" if path.startswith("/living-dungeon") else "microphone=()") in policy, policy
        evidence["checks"].append({"path": path, "status": response.status, "permissionsPolicy": policy})

for language in ["nb", "en"]:
    audio = Path(f"/private/tmp/living-dungeon-dictation-{language}.wav").read_bytes()
    assert len(audio) > 10_000
    started = time.monotonic()
    request = urllib.request.Request(base + "/api/living-dungeon/transcribe", data=audio, headers={"Content-Type": "audio/wav", "Origin": base}, method="POST")
    with urllib.request.urlopen(request, timeout=35) as response:
        reply = json.load(response)
        assert response.status == 200
        assert 20 < len(reply["text"]) <= 1000
        assert "milo" in reply["text"].lower()
        assert response.headers.get("cache-control") == "no-store"
        evidence["checks"].append({"kind": "generated speech transcription", "language": language, "audioBytes": len(audio), "status": response.status, "text": reply["text"], "seconds": round(time.monotonic() - started, 2)})
out.write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
print(json.dumps(evidence, ensure_ascii=False, indent=2))

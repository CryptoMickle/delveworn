# Camera test stabilization

The broader regression failed once in the existing WebKit camera test at its first `data-walking=true` check after ArrowRight. The retained trace records `keyboardPress` from 305620.943 to 306381.308: 760.365 ms. The source clamps a short player route to a minimum duration of 180 ms. By the post-key snapshot the player was idle at the accepted destination (87.69%, 48.66%). The test's document keyup handler could therefore arrive after the animation ended, leaving nothing to pause.

The unmodified focused test subsequently passed once in each browser. That supports an intermittent automation clock issue; it does not establish a production movement regression.

Only the camera test harness was changed. A page-local wrapper around native Element.animate detects direct player routes with left/top keyframes, then pauses that returned animation at 35% of its native duration immediately after creation. Other actor and CSS animations are unaffected. All existing walking, origin, redirected feet/width, spoken Stop, navigation persistence, turn, provider-call and historical-save assertions remain unchanged. Production movement was not edited.

Final verification: 6/6 passed in 37.3 seconds (three repetitions per browser), recorded in camera-harness-final.log. ESLint passed, recorded in camera-harness-lint.log. The synthetic voice harness uses no user microphone or paid provider.

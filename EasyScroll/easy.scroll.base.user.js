// ==UserScript==
// @name         Easy Scroll
// @namespace    http://tampermonkey.net/
// @version      2026-02-14
// @description  try to take over the world!
// @author       You
// @match        https://www.aljazeera.com/
// @icon         https://www.google.com/s2/favicons?sz=64&domain=aljazeera.com
//// @require      file:///C:/Users/YourName/Documents/myscript.js
// @grant        none
// ==/UserScript==


// 1. double right click to activate/deactivate
// 2. auto deactivate - e.g. if no movement in 3s
// 3. scroll direction by direction
// 4. smooth gradaul winddown
// 5. indicator - on/off, even speed by color


/**
 * Speed-Based Scrolling Snippet
 * Activates on Middle Mouse Button hold.
 */
(function () {
    'use strict';


    // ========= button


    // 1. Cubic Bézier scroll function with aggressive initial drop and long tail
function cubicTailScroll() {
  const targetPosition = document.documentElement.scrollHeight - window.innerHeight;

  // Speed parameters
  const initialSpeed = 4000; // Starts at 4000px/s
  const finalSpeed = 0;

  const duration = 3000;     // Extended to 3 seconds to let the long tail breathe
  let startTime = null;

  function animationLoop(currentTime) {
    if (!startTime) startTime = currentTime;
    const timeElapsed = currentTime - startTime;

    // Linear time normalized between 0 and 1
    const linearProgress = Math.min(timeElapsed / duration, 1);

    /*
      Cubic Bézier Braking Formula: (1 - t)^3
      By cubing the inverse progress, the velocity plummets instantly.
      For example, at just 20% of the timeline, speed drops by nearly 50%!
    */
    const bezierMultiplier = Math.pow(1 - linearProgress, 3);

    // Calculate precise frame velocity
    const currentSpeedPerSec = finalSpeed + (initialSpeed - finalSpeed) * bezierMultiplier;
    const pixelsPerFrame = currentSpeedPerSec / 60;

    // Commit the scroll step
    const currentScroll = window.scrollY;
    const nextScroll = Math.min(currentScroll + pixelsPerFrame, targetPosition);
    window.scrollTo(0, nextScroll);

    // Continue running until time runs out or we ground out at the bottom
    if (linearProgress < 1 && nextScroll < targetPosition) {
      requestAnimationFrame(animationLoop);
    }
  }

  requestAnimationFrame(animationLoop);
}

// 2. Smart scroll decision-maker
function handleSmartScroll() {
  const totalHeight = document.documentElement.scrollHeight;
  const viewportHeight = window.innerHeight;
  const currentScroll = window.scrollY;

  const isAtBottom = currentScroll + viewportHeight >= totalHeight - 2;

  if (isAtBottom) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  } else {
    cubicTailScroll();
  }
}

// 3. Create the button element dynamically
const button = document.createElement('button');
button.innerText = 'Long Tail Scroll';

// 4. Apply layout styling
Object.assign(button.style, {
  position: 'fixed',
  top: '15px',
  right: '15px',
  padding: '10px 20px',
  backgroundColor: '#6f42c1', // Purple theme for custom curve profiling
  color: 'white',
  border: 'none',
  borderRadius: '4px',
  cursor: 'pointer',
  zIndex: '999999',
  opacity: '0.6',
  transition: 'opacity 0.2s ease'
});

// 5. Inject the button into the webpage document
document.body.appendChild(button);

// 6. Assign event listeners
button.addEventListener('mouseenter', () => button.style.opacity = '1');
button.addEventListener('mouseleave', () => button.style.opacity = '0.6');
button.addEventListener('click', handleSmartScroll);





    // ============ end button




    // end
})();
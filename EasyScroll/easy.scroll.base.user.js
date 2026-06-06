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

    // bezier cubic or quartic works pretty well
    // ========= button



    // ==========================================
    // 1. ENGINE STATES & PARAMETERS
    // ==========================================
    let isScrollEngineActivated = false; // Security gate: True only between triple-click and decay-end

    // Triple-Click State Trackers
    let colorSquare = null;
    let clickCount = 0;
    let clickTimeout = null;
    let isBlueNext = true;

    // Scroll Kinetics Trackers
    let lastCursorX = null;
    let currentVelocity = 0;
    let isLoopActive = false;
    let motionTimeout = null;

    let movementBuffer = [];
    let activeLockedDirection = null;

    // Bézier Timeline Management Variables
    let isDecelerating = false;
    let decayStartTime = null;
    let decayStartVelocity = 0;

    const maxSpeed = 900;           // Peak target velocity: 900px/s
    const decayDuration = 2300;     // The Quartic decay timeline lasts exactly 2.3 seconds

    // Clean, precise millisecond clock string [HH:MM:SS.mmm]
    function getPrecisionTime() {
        const now = new Date();
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const ms = String(now.getMilliseconds()).padStart(3, '0');
        return `${hours}:${minutes}:${seconds}.${ms}`;
    }

    // ==========================================
    // 2. TRIPLE-CLICK INITIALIZER & TOGGLE
    // ==========================================
    function handleGlobalTripleClick(event) {
        if (event.button !== 0) return; // Only listen to left clicks

        clickCount++;
        clearTimeout(clickTimeout);
        clickTimeout = setTimeout(() => { clickCount = 0; }, 400);

        if (clickCount === 3) {
            clickCount = 0;

            // Awaken the scrolling module for this session
            if (!isScrollEngineActivated) {
                isScrollEngineActivated = true;
                console.log(`%c🔓 [${getPrecisionTime()}] SECURITY UNLOCKED: Scroll detection active. Wave your mouse left/right.`, "color: #28a745; font-weight: bold;");
            }

            // Generate or fetch the square element
            if (!colorSquare) {
                colorSquare = document.createElement('div');
                Object.assign(colorSquare.style, {
                    position: 'fixed',
                    bottom: '15px',
                    right: '15px',
                    width: '80px',
                    height: '80px',
                    borderRadius: '8px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
                    zIndex: '999999',
                    transition: 'background-color 0.25s ease, transform 0.1s ease, opacity 0.3s ease'
                });
                document.body.appendChild(colorSquare);
            }

            // Restore full solid opacity on wake/toggle events
            colorSquare.style.opacity = '1';

            // Flip color assignments
            if (isBlueNext) {
                colorSquare.style.backgroundColor = '#007bff'; // Electric Blue
                console.log(`%c🔵 [${getPrecisionTime()}] Square Update: Toggled to BLUE (100% Opacity)`, "color: #007bff; font-weight: bold;");
            } else {
                colorSquare.style.backgroundColor = '#28a745'; // Emerald Green
                console.log(`%c🟢 [${getPrecisionTime()}] Square Update: Toggled to GREEN (100% Opacity)`, "color: #28a745; font-weight: bold;");
            }

            // Pop bounce animation feedback
            colorSquare.style.transform = 'scale(1.1)';
            setTimeout(() => colorSquare.style.transform = 'scale(1)', 100);

            isBlueNext = !isBlueNext;
        }
    }

    window.addEventListener('mousedown', handleGlobalTripleClick);

    // ==========================================
    // 3. CORE MOTION & BÉZIER SCROLL PROCESSOR
    // ==========================================
    function masterScrollLoop(currentTime) {
        const targetBottom = document.documentElement.scrollHeight - window.innerHeight;
        const currentScroll = window.scrollY;

        if (isDecelerating) {
            if (!decayStartTime) decayStartTime = currentTime;
            const timeElapsed = currentTime - decayStartTime;
            const linearProgress = Math.min(timeElapsed / decayDuration, 1);

            // Quartic deceleration calculation loop
            const bezierMultiplier = Math.pow(1 - linearProgress, 4);
            currentVelocity = decayStartVelocity * bezierMultiplier;

            // TARGET REACHED: Velocity decays out to absolute zero timeline limits
            if (linearProgress >= 1) {
                console.log(`%c🏁 [${getPrecisionTime()}] Bézier Timeline: Finished. Engine Idle.`, "color: #28a745; font-weight: bold;");

                // Drop square visibility metrics down to 70% transparency (30% opacity)
                if (colorSquare) {
                    colorSquare.style.opacity = '0.3';
                }

                // LOCK DOWN SYSTEM: Turn off scroll module completely until the next triple click
                isScrollEngineActivated = false;
                console.log(`%c🔒 [${getPrecisionTime()}] SECURITY LOCKED: Speed hit 0. Square dimmed. Mouse tracking exited until next triple click.`, "color: #dc3545; font-weight: bold;");

                resetDetectionSession();
                return;
            }
        }

        const pixelsPerFrame = currentVelocity / 60;
        const nextScroll = Math.max(0, Math.min(currentScroll + pixelsPerFrame, targetBottom));
        window.scrollTo(0, nextScroll);

        // Stop script loop instantly if hitting page boundary floors
        if ((currentVelocity > 0 && nextScroll >= targetBottom) || (currentVelocity < 0 && nextScroll <= 0)) {
            if (currentVelocity > 0 && nextScroll >= targetBottom) {
                window.scrollTo({ top: 0, behavior: 'auto' });
                console.log(`%c🔼 [${getPrecisionTime()}] Boundary: Teleported to Top`, "color: #6f42c1; font-weight: bold;");
            } else {
                console.log(`%c🛑 [${getPrecisionTime()}] Boundary: Touched Top Edge`, "color: #dc3545; font-weight: bold;");
            }

            // Force lockdown on boundary hits
            if (colorSquare) colorSquare.style.opacity = '0.3';
            isScrollEngineActivated = false;
            console.log(`%c🔒 [${getPrecisionTime()}] SECURITY LOCKED: Boundary hit. Square dimmed. Engine locked.`, "color: #dc3545; font-weight: bold;");

            resetDetectionSession();
            return;
        }

        requestAnimationFrame(masterScrollLoop);
    }

    function resetDetectionSession() {
        currentVelocity = 0;
        isLoopActive = false;
        activeLockedDirection = null;
        movementBuffer = [];
        isDecelerating = false;
        decayStartTime = null;
        decayStartVelocity = 0;
        lastCursorX = null; // FIX: Force tracking coordinate history to clear out on session conclusion
        console.log(`%c🔄 [${getPrecisionTime()}] Session Reset: System Idle`, "color: #6c757d; font-weight: bold;");
    }

    function triggerDirectionalBurst(direction) {
        if (isDecelerating) {
            isDecelerating = false;
            decayStartTime = null;
            if (colorSquare) colorSquare.style.opacity = '1';
            console.log(`%c⚡ [${getPrecisionTime()}] Movement Resumed: Restoring cruise speed`, "color: #00b0ff; font-weight: bold;");
        }

        if (direction === 'DOWN') {
            currentVelocity = maxSpeed;
        } else if (direction === 'UP') {
            currentVelocity = -maxSpeed;
        }

        if (!isLoopActive) {
            isLoopActive = true;
            requestAnimationFrame(masterScrollLoop);
        }
    }

    function handleMouseMovement(event) {
        // SECURITY GATE: Absolute block if system isn't currently activated by a triple click
        if (!isScrollEngineActivated) return;

        // Set initial anchor position for this brand new session tracking window
        if (lastCursorX === null) {
            lastCursorX = event.clientX;
            return;
        }

        clearTimeout(motionTimeout);

        motionTimeout = setTimeout(() => {
            if (activeLockedDirection !== null && !isDecelerating) {
                isDecelerating = true;
                decayStartTime = null;
                decayStartVelocity = currentVelocity;
                console.log(`%c⏸️ [${getPrecisionTime()}] Cursor Stopped: Initialising ${decayDuration}ms Quartic Bézier Decay Timeline...`, "color: #fd7e14; font-weight: bold;");
            }
        }, 150);

        const currentCursorX = event.clientX;
        const currentVector = currentCursorX > lastCursorX ? 'R' : 'L';
        lastCursorX = currentCursorX;

        if (activeLockedDirection !== null) {
            triggerDirectionalBurst(activeLockedDirection);
            return;
        }

        movementBuffer.push(currentVector);
        if (movementBuffer.length > 10) {
            movementBuffer.shift();
        }

        const rightCount = movementBuffer.filter(v => v === 'R').length;
        const leftCount = movementBuffer.filter(v => v === 'L').length;

        console.log(
            `%c📊 [${getPrecisionTime()}] Raw Detection Event | Buffer: [${movementBuffer.join(', ')}] | Right: ${rightCount}/10, Left: ${leftCount}/10`,
            "color: #bc5090;"
        );

        if (rightCount >= 7) {
            activeLockedDirection = 'DOWN';
            if (colorSquare) colorSquare.style.opacity = '1';
            console.log(`%c🔒 [${getPrecisionTime()}] Threshold Met! Locking Direction: DOWN (Constant Cruise)`, "color: #28a745; font-weight: bold;");
            triggerDirectionalBurst('DOWN');
        } else if (leftCount >= 7) {
            activeLockedDirection = 'UP';
            if (colorSquare) colorSquare.style.opacity = '1';
            console.log(`%c🔒 [${getPrecisionTime()}] Threshold Met! Locking Direction: UP (Constant Cruise)`, "color: #28a745; font-weight: bold;");
            triggerDirectionalBurst('UP');
        }
    }

    // ==========================================
    // 4. CONTROL BUTTON INIT
    // ==========================================
    const button = document.createElement('button');
    button.innerText = 'Bézier Hybrid 900';
    Object.assign(button.style, {
        position: 'fixed',
        top: '15px',
        right: '15px',
        padding: '10px 20px',
        backgroundColor: '#6c757d',
        color: 'white',
        fontWeight: 'bold',
        border: 'none',
        borderRadius: '4px',
        cursor: 'pointer',
        zIndex: '999999',
        opacity: '0.6',
        transition: 'opacity 0.2s ease'
    });
    document.body.appendChild(button);

    button.addEventListener('mouseenter', () => button.style.opacity = '1');
    button.addEventListener('mouseleave', () => button.style.opacity = '0.6');
    button.addEventListener('click', () => {
        if (!isScrollEngineActivated) {
            console.log(`%c⚠️ [${getPrecisionTime()}] Override Blocked: You must triple left-click anywhere first to unlock the engine.`, "color: #dc3545; font-weight: bold;");
            return;
        }
        console.log(`%c🖱️ [${getPrecisionTime()}] Manual Override: Forcing Cruise DOWN`, "color: #28a745; font-weight: bold;");
        activeLockedDirection = 'DOWN';
        if (colorSquare) colorSquare.style.opacity = '1'; triggerDirectionalBurst('DOWN');
    });
    window.addEventListener('mousemove', handleMouseMovement);













    // ============ end button




    // end
})();
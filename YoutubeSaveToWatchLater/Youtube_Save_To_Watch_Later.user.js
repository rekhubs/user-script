// ==UserScript==
// @name         YouTube Save to Watch Later
// @namespace    rekhubs.user-script
// @version      0.8.1
// @description  Add a hover button to YouTube video cards to save the video to Watch Later
// @match        https://www.youtube.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @grant        none
// @run-at       document-start
// ==/UserScript==

(() => {
  'use strict';

  const LOG_PREFIX = '[YouTube Save to Watch Later]';
  const BUTTON_CLASS = 'rk-save-to-watch-later';
  const TOAST_CLASS = 'rk-watch-later-toast';
  const CARD_SELECTOR = [
    'yt-lockup-view-model',
    'ytd-rich-item-renderer',
    'ytd-grid-video-renderer',
    'ytd-video-renderer'
  ].join(',');

  const styles = document.createElement('style');
  styles.textContent = `
    .${BUTTON_CLASS} {
      position: absolute;
      z-index: 1000;
      top: 8px;
      left: 8px;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: 18px;
      background: rgba(15, 15, 15, 0.92);
      color: #fff;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transform: scale(0.96);
      transition: opacity 120ms ease, transform 120ms ease, background 120ms ease;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    }
    *:hover > .${BUTTON_CLASS},
    ytd-rich-item-renderer:hover .${BUTTON_CLASS},
    ytd-grid-video-renderer:hover .${BUTTON_CLASS},
    ytd-video-renderer:hover .${BUTTON_CLASS},
    yt-lockup-view-model:hover .${BUTTON_CLASS},
    .${BUTTON_CLASS}:focus-visible {
      opacity: 1;
      transform: scale(1);
    }
    .${BUTTON_CLASS}:hover {
      background: #0f0f0f;
    }
    .${BUTTON_CLASS}[data-state="saved"] {
      background: #065fd4;
      opacity: 1;
    }
    .${BUTTON_CLASS}[data-state="error"] {
      background: #cc0000;
      opacity: 1;
    }
    .${BUTTON_CLASS}[data-state="busy"] {
      opacity: 1;
    }
    .${BUTTON_CLASS}[data-state="busy"]::before {
  content: "";
  position: absolute;
  z-index: 1001;
  left: 0;
  top: -18px;
  width: 96px;
  height: 8px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 8px;
  background: linear-gradient(
    90deg,
    rgba(25, 25, 25, 0.82) 0 18%,
    rgba(255, 255, 255, 0.84) 18% 58%,
    rgba(25, 25, 25, 0.82) 58% 100%
  );
  background-size: 96px 100%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.38);
  animation: rk-watch-later-progress 1.1s ease-in-out infinite alternate;
}

    @keyframes rk-watch-later-progress {
      from { background-position: -48px 0; }
      to { background-position: 48px 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .${BUTTON_CLASS}[data-state="busy"]::before {
        animation: none;
      }
    }
    .${BUTTON_CLASS} svg {
      width: 20px;
      height: 20px;
      fill: currentColor;
    }
    .${TOAST_CLASS} {
      position: fixed;
      z-index: 2147483647;
      left: 50%;
      bottom: 24px;
      max-width: min(480px, calc(100vw - 32px));
      transform: translate(-50%, 16px);
      padding: 10px 16px;
      border-radius: 8px;
      background: rgba(33, 33, 33, 0.92);
      color: #fff;
      font: 14px/20px "YouTube Sans", "Segoe UI", Arial, sans-serif;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
      border: 1px solid rgba(255, 255, 255, 0.10);
      backdrop-filter: blur(8px);
      opacity: 0;
      pointer-events: none;
      transition: opacity 180ms ease, transform 180ms ease;
    }
    .${TOAST_CLASS}[data-visible="true"] {
      opacity: 1;
      transform: translate(-50%, 0);
    }
  `;

  function addStyles() {
    if (!styles.isConnected) {
      (document.head || document.documentElement).appendChild(styles);
    }
  }

  function getVideoId(card) {
    const link = card.querySelector(
      'a[href*="/watch?"], a[href^="/shorts/"], a[href^="/watch"]'
    );
    if (!link) return null;

    try {
      const url = new URL(link.href, location.origin);
      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/')[2] || null;
      }
      return url.searchParams.get('v');
    } catch {
      return null;
    }
  }

  function findThumbnail(card) {
    return card.querySelector(
      'yt-thumbnail-view-model, ytd-thumbnail, a[href*="/watch?"], a[href^="/shorts/"]'
    );
  }

  let toastElement = null;
  let toastTimer = null;

  function showToast(message, tone = 'default', duration = 3500) {
    if (!toastElement) {
      toastElement = document.createElement('div');
      toastElement.className = TOAST_CLASS;
      toastElement.setAttribute('role', 'status');
      toastElement.setAttribute('aria-live', 'polite');
      (document.body || document.documentElement).appendChild(toastElement);
    }

    toastElement.textContent = message || 'Watch Later request completed.';
    toastElement.dataset.tone = tone;
    toastElement.dataset.visible = 'true';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastElement.dataset.visible = 'false';
    }, duration);
  }

  function setButtonIcon(button, icon) {
    const path = button.querySelector('path');
    if (!path) return;
    path.setAttribute(
      'd',
      icon === 'check'
        ? 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'
        : 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z'
    );
  }

  function getResponseMessage(result) {
    if (result?.error?.message) return result.error.message;

    const modal = result?.actions?.find((action) =>
      action.openPopupAction?.popup?.modalWithTitleAndButtonRenderer
    )?.openPopupAction?.popup?.modalWithTitleAndButtonRenderer;
    if (modal) {
      const title = modal.title?.runs?.map((run) => run.text).join('') ||
        modal.title?.simpleText;
      const content = modal.content?.runs?.map((run) => run.text).join('') ||
        modal.content?.simpleText;
      return [title, content].filter(Boolean).join(': ') || null;
    }

    return null;
  }

  function makeButton(card) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = BUTTON_CLASS;
    button.setAttribute('aria-label', 'Save to Watch Later');
    button.title = 'Save to Watch Later';
    button.dataset.videoId = getVideoId(card);
    button.dataset.currentVideoId = button.dataset.videoId;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z'
    );
    svg.appendChild(path);
    button.appendChild(svg);

    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();

      if (button.dataset.state === 'busy') return;
      if (button.dataset.state === 'saved') {
        showToast('This video is already in Watch Later.', 'success');
        return;
      }
      button.dataset.state = 'busy';
      button.setAttribute('aria-busy', 'true');

      const videoId = button.dataset.videoId || getVideoId(card);
      if (!videoId) {
        console.warn(LOG_PREFIX, 'button click ignored: no video ID');
        button.dataset.state = 'error';
        button.removeAttribute('aria-busy');
        showToast('Could not identify this video.', 'error');
        setTimeout(() => delete button.dataset.state, 1800);
        return;
      }

      console.info(LOG_PREFIX, 'Watch Later button clicked', { videoId });
      try {
        const outcome = await saveToWatchLater(videoId);
        if (button.dataset.videoId !== videoId) return;
        console.info(LOG_PREFIX, 'Watch Later save completed', { videoId });
        button.dataset.state = 'saved';
        button.removeAttribute('aria-busy');
        button.title = 'Saved to Watch Later';
        setButtonIcon(button, 'check');
        showToast(outcome.message, 'success');
      } catch (error) {
        if (button.dataset.videoId !== videoId) return;
        console.error(LOG_PREFIX, 'Watch Later save failed', {
          videoId,
          message: error?.message,
          error
        });
        button.dataset.state = 'error';
        button.removeAttribute('aria-busy');
        button.title = 'Could not save to Watch Later';
        showToast(error?.message || 'Could not save to Watch Later.', 'error');
        setTimeout(() => delete button.dataset.state, 1800);
      }
    });

    return button;
  }

  function getClientContext() {
    if (window.ytcfg) {
      const context = window.ytcfg.get('INNERTUBE_CONTEXT');
      if (context) return context;
    }

    return {
      client: {
        clientName: 'WEB',
        clientVersion: '2.20261230.01.00'
      }
    };
  }

  function getSapisid() {
    const cookies = document.cookie.split(';').map((cookie) => cookie.trim());
    for (const name of ['SAPISID', '__Secure-3PAPISID', '__Secure-1PAPISID']) {
      const prefix = `${name}=`;
      const cookie = cookies.find((item) => item.startsWith(prefix));
      if (cookie) return cookie.slice(prefix.length);
    }
    return null;
  }

  function detectLoginState() {
    const ytcfgLoggedIn = window.ytcfg?.get?.('LOGGED_IN');
    const context = window.ytcfg?.get?.('INNERTUBE_CONTEXT');
    const contextUser = context?.user;
    const sapisid = getSapisid();
    const accountMenu = document.querySelector(
      'ytd-topbar-menu-button-renderer button[aria-label], ' +
      'button#avatar-btn, ' +
      'button[aria-label*="Account" i]'
    );
    const signInLink = document.querySelector(
      'a[href*="accounts.google.com/ServiceLogin"]'
    );

    const cfgSaysLoggedIn =
      ytcfgLoggedIn === true ||
      ytcfgLoggedIn === 1 ||
      ytcfgLoggedIn === '1';
    const contextSaysLoggedIn =
      contextUser?.accountIndex !== undefined &&
      contextUser?.accountIndex !== null;
    const sessionSignalsSaysLoggedIn =
      Boolean(sapisid) && Boolean(accountMenu) && !signInLink;

    let loggedIn;
    if (cfgSaysLoggedIn || contextSaysLoggedIn || sessionSignalsSaysLoggedIn) {
      loggedIn = true;
    } else if (
      ytcfgLoggedIn === false ||
      ytcfgLoggedIn === 0 ||
      ytcfgLoggedIn === '0' ||
      Boolean(signInLink)
    ) {
      loggedIn = false;
    } else {
      loggedIn = null;
    }

    return {
      loggedIn,
      cfgSaysLoggedIn,
      contextSaysLoggedIn,
      sapisidPresent: Boolean(sapisid),
      accountMenuPresent: Boolean(accountMenu),
      signInLinkPresent: Boolean(signInLink)
    };
  }

  function logLoginState(stage) {
    const state = detectLoginState();
    console.info(
      LOG_PREFIX,
      `login detection (${stage})`,
      state.loggedIn === null
        ? 'unknown'
        : state.loggedIn
          ? 'logged in'
          : 'logged out',
      state
    );
    return state;
  }

  async function getSapisidAuthorization() {
    const sapisid = getSapisid();
    if (!sapisid || !window.crypto?.subtle) return null;

    const timestamp = Math.floor(Date.now() / 1000);
    const origin = location.origin;
    const source = `${timestamp} ${sapisid} ${origin}`;
    const digest = await crypto.subtle.digest(
      'SHA-1',
      new TextEncoder().encode(source)
    );
    const hash = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0')
    ).join('');

    return `SAPISIDHASH ${timestamp}_${hash}`;
  }

  async function saveToWatchLater(videoId) {
    logLoginState('before request');

    const apiKey = window.ytcfg?.get('INNERTUBE_API_KEY');
    if (!apiKey) {
      throw new Error('YouTube API key is not available');
    }

    const authorization = await getSapisidAuthorization();
    console.info(LOG_PREFIX, 'prepared authenticated request', {
      videoId,
      hasApiKey: true,
      hasAuthorization: Boolean(authorization),
      endpoint: 'browse/edit_playlist',
      playlistId: 'WL'
    });
    const headers = {
      'Content-Type': 'application/json',
      'X-Goog-Visitor-Id': window.ytcfg?.get('VISITOR_DATA') || '',
      'X-Origin': location.origin,
      'X-Youtube-Bootstrap-Logged-In': 'true'
    };
    if (authorization) headers.Authorization = authorization;

    const response = await fetch(
      `https://www.youtube.com/youtubei/v1/browse/edit_playlist?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          context: getClientContext(),
          playlistId: 'WL',
          actions: [{
            action: 'ACTION_ADD_VIDEO',
            addedVideoId: videoId
          }]
        })
      }
    );

    if (!response.ok) {
      console.error(LOG_PREFIX, 'Watch Later request HTTP failure', {
        videoId,
        status: response.status
      });
      throw new Error(`YouTube returned HTTP ${response.status}`);
    }

    const result = await response.json();
    console.info(LOG_PREFIX, 'Watch Later request response', {
      videoId,
      status: result?.status || 'STATUS_OK',
      hasError: Boolean(result?.error),
      actionCount: result?.actions?.length || 0
    });
    if (result?.error) {
      throw new Error(getResponseMessage(result) || 'YouTube rejected the request');
    }
    if (result?.status === 'STATUS_FAILED') {
      const responseMessage = getResponseMessage(result);
      const signInRequired = result.actions?.some((action) =>
        action.openPopupAction?.popup?.modalWithTitleAndButtonRenderer
      );
      if (signInRequired) {
        throw new Error(responseMessage || (authorization
          ? 'YouTube rejected the authenticated Watch Later request'
          : 'YouTube session is not authenticated'));
      }
      throw new Error(responseMessage || 'YouTube rejected the Watch Later request');
    }

    if (result?.status && result.status !== 'STATUS_SUCCEEDED') {
      throw new Error(`Watch Later update returned unexpected status: ${result.status}`);
    }

    return {
      status: result?.status || 'STATUS_SUCCEEDED',
      message: 'Saved to Watch Later.'
    };
  }

  function processCard(card) {
    const videoId = getVideoId(card);
    if (!videoId) return;

    const existingButton = card.querySelector(`.${BUTTON_CLASS}`);
    if (existingButton) {
      if (existingButton.dataset.videoId !== videoId) {
        existingButton.dataset.videoId = videoId;
        existingButton.dataset.currentVideoId = videoId;
        delete existingButton.dataset.state;
        existingButton.removeAttribute('aria-busy');
        setButtonIcon(existingButton, 'add');
        existingButton.title = 'Save to Watch Later';
        existingButton.setAttribute('aria-label', 'Save to Watch Later');
      }
      return;
    }

    const thumbnail = findThumbnail(card);
    if (!thumbnail) return;

    let target = thumbnail;
    if (thumbnail.tagName === 'A') target = thumbnail.parentElement || thumbnail;
    const position = getComputedStyle(target).position;
    if (position === 'static') target.style.position = 'relative';

    target.appendChild(makeButton(card));
    console.debug(LOG_PREFIX, 'added Watch Later button', { videoId });
  }

  function processAll() {
    addStyles();
    document.querySelectorAll(CARD_SELECTOR).forEach(processCard);
  }

  function start() {
    logLoginState('page/script start');
    processAll();

    window.addEventListener('load', () => {
      logLoginState('window load');
    }, { once: true });

    let mutationFrame = 0;
    const pendingNodes = new Set();
    const observer = new MutationObserver((mutations) => {
      // processAll remains the initial full scan; subsequent mutations only inspect added nodes.
      const records = Array.isArray(mutations)
        ? mutations
        : typeof mutations?.length === 'number'
          ? Array.from(mutations)
          : [mutations].filter(Boolean);
      for (const mutation of records) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) pendingNodes.add(node);
        }
      }
      if (mutationFrame) return;
      mutationFrame = window.requestAnimationFrame(() => {
        mutationFrame = 0;
        for (const node of pendingNodes) {
          if (!node.isConnected) continue;
          if (node.matches?.(CARD_SELECTOR)) {
            processCard(node);
          } else {
            const card = node.closest?.(CARD_SELECTOR);
            if (card) {
              processCard(card);
              continue;
            }
            node.querySelectorAll?.(CARD_SELECTOR).forEach(processCard);
          }
        }
        pendingNodes.clear();
      });
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  addStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();

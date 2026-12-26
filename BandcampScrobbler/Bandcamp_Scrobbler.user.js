// ==UserScript==
// @name         Bandcamp Scrobbler
// @namespace    https://github.com/rekhubs/user-script
// @description  Scrobble tracks played on Bandcamp Discover and album pages to Last.fm
// @match        https://bandcamp.com/discover*
// @match        https://*.bandcamp.com/album/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=bandcamp.com
// @require      https://justan.github.io/gmscrobber/simple_scrobbler_user.js
// @version      0.1.0
// @author       rekhubs
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  var CHECK_INTERVAL = 1000;

  function text(selector, root) {
    var element = root.querySelector(selector);
    return element ? element.textContent.trim() : '';
  }

  function parseTime(value) {
    var parts = String(value).trim().split(':');

    if (parts.length !== 2) {
      return NaN;
    }

    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  function getSongInfo() {
    console.log('[Bandcamp Scrobbler] getSongInfo() entered');
    var discoverPlayer = document.querySelector('#floating-player');
    var albumPlayer = document.querySelector('#trackInfo .inline_player');
    var player = discoverPlayer || albumPlayer;

    if (!player) {
      console.log('[Bandcamp Scrobbler] No floating or album player box detected');
      return {};
    }

    var song = {};

    if (discoverPlayer) {
      console.log('[Bandcamp Scrobbler] Discover floating player detected');

      var progress = player.querySelector('.track-progress');
      var range = progress && progress.querySelector('input[type="range"]');
      var modelvalue = progress && progress.getAttribute('modelvalue');

      song.title = text('.track-title .title-text strong', player);
      song.artist = text('.artist-name', player).replace(/^by\s+/i, '');
      song.duration = range ? Number(range.max) : NaN;
      song.playTime = modelvalue !== null ? Number(modelvalue) : NaN;

      if (!Number.isFinite(song.duration)) {
        song.duration = parseTime(text('.track-progress .time:last-child', player));
      }

      if (!Number.isFinite(song.playTime)) {
        song.playTime = parseTime(text('.track-progress .time:first-child', player));
      }
    } else {
      console.log('[Bandcamp Scrobbler] Album inline player detected');

      song.title = text('.track_info .title', player);
      song.artist = text('#name-section h3 a', document);
      song.album = text('#name-section h2.trackTitle', document);
      song.duration = parseTime(text('.time_total', player));
      song.playTime = parseTime(text('.time_elapsed', player));
    }

    console.log('[Bandcamp Scrobbler] Main song props:', {
      title: song.title,
      artist: song.artist,
      album: song.album,
      duration: song.duration,
      playTime: song.playTime
    });

    return song;
  }

  function init() {
    console.log('[Bandcamp Scrobbler] Scrobbler initialized');
    scrobber.setSongInfoFN(getSongInfo, {
      checktime: CHECK_INTERVAL
    });
  }

  console.log('[Bandcamp Scrobbler] Userscript loaded');

  var scrobber = new Scrobbler({
    name: 'Bandcamp',
    ready: init
  });
})();

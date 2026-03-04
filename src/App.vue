<script setup>
import { useMediaPlayer } from './composables/useMediaPlayer'
import PlayerWindow from './components/PlayerWindow.vue'
import PlaylistWindow from './components/PlaylistWindow.vue'

const player = useMediaPlayer()
</script>

<template>
  <div class="desktop">
    <div class="player-layout">
      <PlayerWindow :player="player" />
      <PlaylistWindow :player="player" />
    </div>
  </div>
</template>

<style scoped>
.desktop {
  min-height: 100vh;
  background: #333333;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: center;
  justify-content: center;
  padding: clamp(16px, 4vw, 32px);
  font-family: 'MS Sans Serif', 'Chicago', 'Tahoma', sans-serif;
  box-sizing: border-box;
}

.player-layout {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: center;
  gap: clamp(16px, 3vw, 24px);
  max-width: 100%;
}
</style>

<style>
/* Global: Pioneer-style metallic silver + neon blue */
body {
  margin: 0;
  font-family: 'MS Sans Serif', 'Chicago', 'Tahoma', sans-serif;
  background: #333333;
}
#app {
  min-height: 100vh;
}

/* Override 98.css for metallic/silver windows with neon blue highlights */
.window {
  background: linear-gradient(180deg, #d8d8d8 0%, #c0c0c0 100%);
  border: 1px solid #808080;
  box-shadow: inset 1px 1px 0 #fff, 2px 2px 4px rgba(0, 0, 0, 0.25);
}

.title-bar {
  background: linear-gradient(180deg, #808080 0%, #606060 100%) !important;
  border-bottom: 1px solid #505050;
}

.title-bar-text {
  color: #00d4ff !important;
  text-shadow: 0 0 8px rgba(0, 212, 255, 0.6);
}

/* Playlist: static title only, centered */
.title-bar-static {
  display: flex !important;
  justify-content: center;
  align-items: center;
  padding: 4px 8px !important;
}

.title-bar-static .title-bar-text {
  margin: 0;
}

/* Player only: marquee title bar – large pixel font, left-to-right scroll */
.player-window .title-bar-marquee {
  display: block !important;
  padding: 0 !important;
  overflow: hidden;
  width: 100%;
  box-sizing: border-box;
}

.player-window .title-bar-marquee .marquee-wrap {
  overflow: hidden;
  width: 100%;
  min-height: 36px;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  position: relative;
}

/* Single line: inner is as wide as two copies of the full text, no fixed % so nothing clips */
.player-window .title-bar-marquee .marquee-inner {
  display: inline-flex;
  flex-shrink: 0;
  width: max-content;
  animation: player-marquee 36s linear infinite;
  font-family: 'Press Start 2P', cursive;
  font-size: 14px;
  color: #00d4ff !important;
  text-shadow: 0 0 8px rgba(0, 212, 255, 0.6);
  padding: 8px 0;
}

.player-window .title-bar-marquee .marquee-inner span {
  flex: 0 0 auto;
  white-space: nowrap;
  padding-right: 3em;
}

/* Left-to-right: content moves right (-50% -> 0), so text moves left to right on screen */
@keyframes player-marquee {
  0% {
    transform: translateX(-50%);
  }
  100% {
    transform: translateX(0);
  }
}

.window-body {
  background: #d0d0d0 !important;
  border: 1px solid #b0b0b0;
}

/* Neon blue accent for buttons on focus/hover */
button:focus,
button:hover {
  outline: 1px solid #00d4ff;
  box-shadow: 0 0 6px rgba(0, 212, 255, 0.4);
}

/* Dials (seek, volume) - same grey tone as Play/Pause buttons */
input[type="range"]::-webkit-slider-thumb {
  background: linear-gradient(180deg, #e0e0e0 0%, #c0c0c0 100%);
  border: 1px solid #808080;
  box-shadow: 1px 1px 0 #fff, inset 0 0 0 1px #a0a0a0;
}

input[type="range"]::-moz-range-thumb {
  background: linear-gradient(180deg, #e0e0e0 0%, #c0c0c0 100%);
  border: 1px solid #808080;
  box-shadow: 1px 1px 0 #fff, inset 0 0 0 1px #a0a0a0;
}

input[type="range"]::-webkit-slider-runnable-track {
  background: #c0c0c0;
  border: 1px solid #808080;
}

input[type="range"]::-moz-range-track {
  background: #c0c0c0;
  border: 1px solid #808080;
}
</style>

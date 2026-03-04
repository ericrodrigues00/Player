<script setup>
import { ref, onMounted, onUnmounted, watch, computed, nextTick } from 'vue'

const props = defineProps({
  player: { type: Object, required: true },
})

const audioRef = ref(null)
const videoRef = ref(null)
const canvasRef = ref(null)
let unbindEvents = null
let audioContext = null
let analyser = null
let animationId = null
const dataArray = ref(null)
const bufferLength = ref(0)

const currentItem = computed(() => props.player.getCurrentItem())
const isVideo = computed(() => currentItem.value?.type === 'video')
const showVisualizer = computed(() => !isVideo.value && currentItem.value)
const seekPercent = computed(() => {
  const d = props.player.duration.value
  const t = props.player.currentTime.value
  if (!d || d <= 0) return 0
  return Math.min(100, (t / d) * 100)
})

const filledVolumeSegments = computed(() =>
  Math.round(props.player.volume.value * 12)
)

const VOLUME_STEP = 1 / 12

function volumeDown() {
  const v = Math.max(0, props.player.volume.value - VOLUME_STEP)
  props.player.setVolume(v)
}

function volumeUp() {
  const v = Math.min(1, props.player.volume.value + VOLUME_STEP)
  props.player.setVolume(v)
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

function setupVisualizer() {
  const audio = audioRef.value
  const canvas = canvasRef.value
  if (!audio || !canvas || !audio.src) return
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)()
      const source = audioContext.createMediaElementSource(audio)
      analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      analyser.connect(audioContext.destination)
      source.connect(analyser)
      bufferLength.value = analyser.frequencyBinCount
      dataArray.value = new Uint8Array(analyser.frequencyBinCount)
    }
    if (audioContext.state === 'suspended') audioContext.resume()
    drawBars()
  } catch (_) {}
}

function drawBars() {
  const canvas = canvasRef.value
  if (!canvas || !analyser || !dataArray.value) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const W = canvas.width
  const H = canvas.height
  // Use only left half of spectrum (bass/mids), fewer bars, full width
  const barCount = 12
  const gap = 4
  const barWidth = (W - (barCount + 1) * gap) / barCount
  const segmentHeight = 8
  const segmentGap = 2
  const maxSegments = Math.floor((H - 4) / (segmentHeight + segmentGap))

  analyser.getByteFrequencyData(dataArray.value)

  ctx.fillStyle = '#1a1a1a'
  ctx.fillRect(0, 0, W, H)

  const halfLen = Math.floor(bufferLength.value / 2)
  for (let i = 0; i < barCount; i++) {
    const binIndex = Math.floor((i / barCount) * halfLen)
    const v = dataArray.value[binIndex] || 0
    const segmentCount = Math.min(maxSegments, Math.max(0, Math.round((v / 255) * maxSegments)))
    const x = gap + i * (barWidth + gap)

    ctx.fillStyle = '#00d4ff'
    ctx.shadowColor = 'rgba(0, 212, 255, 0.8)'
    ctx.shadowBlur = 4
    for (let s = 0; s < segmentCount; s++) {
      const y = H - 2 - (s + 1) * (segmentHeight + segmentGap) + segmentGap
      ctx.fillRect(x, y, barWidth, segmentHeight)
    }
    ctx.shadowBlur = 0
  }

  animationId = requestAnimationFrame(drawBars)
}

function stopVisualizer() {
  if (animationId) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
}

watch(showVisualizer, (show) => {
  if (!show) {
    stopVisualizer()
    return
  }
  nextTick(() => setupVisualizer())
})

onMounted(() => {
  nextTick(() => {
    props.player.setMediaRefs(audioRef.value, videoRef.value)
    unbindEvents = props.player.bindMediaEvents(audioRef.value, videoRef.value)
    if (props.player.getCurrentItem()) {
      props.player.loadSource()
    }
  })
})

onUnmounted(() => {
  stopVisualizer()
  if (unbindEvents) unbindEvents()
  props.player.revokeCurrentObjectUrl()
  if (audioContext) audioContext.close()
})
</script>

<template>
  <div class="window player-window">
    <div class="title-bar title-bar-marquee">
      <div class="marquee-wrap">
        <div class="marquee-inner">
          <span>Vintage Media Player _ . _ &lt; * &gt; _ . _ Now Playing: {{ currentItem ? currentItem.name : '—' }} _ . _ &lt; * &gt; _ . _</span>
          <span>Vintage Media Player _ . _ &lt; * &gt; _ . _ Now Playing: {{ currentItem ? currentItem.name : '—' }} _ . _ &lt; * &gt; _ . _</span>
        </div>
      </div>
    </div>
    <div class="window-body">
      <!-- Hidden audio for MP3 -->
      <audio ref="audioRef" style="display: none;"></audio>

      <!-- Video or Visualizer area -->
      <div class="screen-area">
        <video
          v-show="isVideo"
          ref="videoRef"
          class="video-screen"
          playsinline
        ></video>
        <div v-show="showVisualizer" class="visualizer-area">
          <canvas
            ref="canvasRef"
            class="visualizer-canvas"
            width="480"
            height="260"
          ></canvas>
        </div>
        <div v-show="!currentItem" class="placeholder-area">
          <span>Load MP3 or MP4</span>
        </div>
      </div>

      <!-- Seek bar -->
      <div class="field-row" style="align-items: center; margin-top: 8px;">
        <span class="time-label">{{ formatTime(player.currentTime.value) }}</span>
        <input
          type="range"
          min="0"
          max="100"
          :value="seekPercent"
          @input="player.setSeek(Number(($event.target).value))"
          style="flex: 1; margin: 0 8px;"
        />
        <span class="time-label">{{ formatTime(player.duration.value) }}</span>
      </div>

      <!-- Controls -->
      <div class="field-row control-row">
        <button type="button" class="control-btn" title="Previous" aria-label="Previous" @click="player.prev()">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"><path fill="#333" d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>
        </button>
        <button type="button" class="control-btn" title="Play" aria-label="Play" @click="player.play()">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"><path fill="#333" d="M8 5v14l11-7z"/></svg>
        </button>
        <button type="button" class="control-btn" title="Pause" aria-label="Pause" @click="player.pause()">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"><path fill="#333" d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
        </button>
        <button type="button" class="control-btn" title="Next" aria-label="Next" @click="player.next()">
          <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"><path fill="#333" d="M6 6v12h2V6H6zm4 0 8.5 6-8.5 6V6zm10 0v12h2V6h-2z"/></svg>
        </button>
      </div>

      <!-- Volume: icon + down/up buttons + segmented bar -->
      <div class="field-row volume-row">
        <span class="volume-icon" aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
          </svg>
        </span>
        <button type="button" class="volume-btn" title="Volume down" aria-label="Volume down" @click="volumeDown">−</button>
        <div
          class="volume-bar"
          role="slider"
          aria-label="Volume"
          :aria-valuenow="Math.round(player.volume.value * 100)"
          aria-valuemin="0"
          aria-valuemax="100"
          tabindex="0"
        >
          <div
            v-for="i in 12"
            :key="i"
            class="volume-segment"
            :class="{ filled: i <= filledVolumeSegments }"
            @click.stop="player.setVolume(i / 12)"
          />
        </div>
        <button type="button" class="volume-btn" title="Volume up" aria-label="Volume up" @click="volumeUp">+</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.player-window {
  width: min(540px, 92vw);
  min-width: 320px;
}

.screen-area {
  background: linear-gradient(180deg, #1a1a1a 0%, #0d0d0d 100%);
  min-height: clamp(200px, 28vw, 280px);
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px inset #606060;
  box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.5);
}

.video-screen {
  width: 100%;
  max-height: min(320px, 36vw);
  display: block;
}

.visualizer-area {
  width: 100%;
  min-height: clamp(200px, 28vw, 280px);
  display: flex;
  align-items: center;
  justify-content: center;
}

.visualizer-canvas {
  width: 100%;
  height: auto;
  max-height: min(260px, 30vw);
  aspect-ratio: 480 / 260;
  display: block;
}

.placeholder-area {
  color: #00d4ff;
  font-size: clamp(12px, 1.4vw, 14px);
  text-shadow: 0 0 6px rgba(0, 212, 255, 0.5);
}

.time-label {
  font-size: clamp(11px, 1.2vw, 13px);
  min-width: 40px;
  color: #000;
  font-weight: 600;
}

.player-window .window-body {
  padding: clamp(10px, 1.5vw, 16px);
}

.player-window .field-row {
  margin-top: clamp(10px, 1.2vw, 14px);
}

.control-row {
  justify-content: center;
  flex-wrap: wrap;
  gap: 10px;
}

.control-btn {
  width: 48px;
  height: 48px;
  min-width: 48px;
  min-height: 48px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  overflow: visible;
  line-height: 1;
  font-size: 0;
}

.control-btn svg {
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  display: block;
  flex-shrink: 0;
}

.volume-row {
  align-items: center;
}

.volume-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #000;
  flex-shrink: 0;
}

.volume-icon svg {
  display: block;
}

.volume-btn {
  width: 26px;
  height: 26px;
  min-width: 26px;
  min-height: 26px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  line-height: 1;
  flex-shrink: 0;
}

.volume-bar {
  display: flex;
  gap: 3px;
  flex: 1;
  min-height: 24px;
  align-items: center;
  cursor: pointer;
}

.volume-segment {
  flex: 1;
  min-width: 8px;
  height: 18px;
  background: #252525;
  border: 1px solid #3a3a3a;
  box-sizing: border-box;
  transition: background 0.1s ease;
}

.volume-segment.filled {
  background: rgba(0, 212, 255, 0.45);
  border-color: rgba(0, 212, 255, 0.5);
  box-shadow: 0 0 6px rgba(0, 212, 255, 0.35);
}

.upload-label {
  cursor: pointer;
}
</style>

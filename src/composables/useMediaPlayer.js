import { ref, watch, onUnmounted } from 'vue'

export function useMediaPlayer() {
  const playlist = ref([])
  const currentIndex = ref(-1)
  const isPlaying = ref(false)
  const currentTime = ref(0)
  const duration = ref(0)
  const volume = ref(1)
  const currentObjectUrl = ref(null)

  let audioRef = null
  let videoRef = null

  function setMediaRefs(audioEl, videoEl) {
    audioRef = audioEl
    videoRef = videoEl
  }

  function revokeCurrentObjectUrl() {
    if (currentObjectUrl.value) {
      URL.revokeObjectURL(currentObjectUrl.value)
      currentObjectUrl.value = null
    }
  }

  function getCurrentItem() {
    if (currentIndex.value < 0 || currentIndex.value >= playlist.value.length) return null
    return playlist.value[currentIndex.value]
  }

  function getActiveElement() {
    const item = getCurrentItem()
    if (!item) return null
    return item.type === 'audio' ? audioRef : videoRef
  }

  function addFiles(files) {
    if (!files || !files.length) return
    const allowed = ['.mp3', '.mp4']
    const list = Array.from(files).filter((file) => {
      const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
      return allowed.includes(ext)
    })
    list.forEach((file) => {
      const ext = (file.name.split('.').pop() || '').toLowerCase()
      const type = ext === 'mp4' ? 'video' : 'audio'
      const id = `${file.name}-${file.lastModified}`
      playlist.value.push({ id, file, name: file.name, type })
    })
    if (currentIndex.value < 0 && playlist.value.length > 0) {
      currentIndex.value = 0
    }
  }

  function loadSource() {
    const item = getCurrentItem()
    if (!item) return
    revokeCurrentObjectUrl()
    const url = URL.createObjectURL(item.file)
    currentObjectUrl.value = url
    if (item.type === 'audio' && audioRef) {
      audioRef.src = url
      if (videoRef) videoRef.src = ''
    } else if (item.type === 'video' && videoRef) {
      videoRef.src = url
      if (audioRef) audioRef.src = ''
    }
    duration.value = 0
    currentTime.value = 0
  }

  function play(index) {
    if (playlist.value.length === 0) return
    if (typeof index === 'number') {
      currentIndex.value = index
      loadSource()
    } else {
      // Resuming: only load if current element has no source yet
      const el = getActiveElement()
      if (el && !el.src) loadSource()
    }
    const el = getActiveElement()
    if (el) {
      el.volume = volume.value
      el.play().catch(() => {})
    }
  }

  function pause() {
    const el = getActiveElement()
    if (el) el.pause()
  }

  function stop() {
    const el = getActiveElement()
    if (el) {
      el.pause()
      el.currentTime = 0
    }
    currentTime.value = 0
    isPlaying.value = false
  }

  function next() {
    if (playlist.value.length === 0) return
    const nextIdx = (currentIndex.value + 1) % playlist.value.length
    currentIndex.value = nextIdx
    loadSource()
    const el = getActiveElement()
    if (el) {
      el.volume = volume.value
      el.play().catch(() => {})
    }
  }

  function prev() {
    if (playlist.value.length === 0) return
    const prevIdx = currentIndex.value <= 0 ? playlist.value.length - 1 : currentIndex.value - 1
    currentIndex.value = prevIdx
    loadSource()
    const el = getActiveElement()
    if (el) {
      el.volume = volume.value
      el.play().catch(() => {})
    }
  }

  function setVolume(value) {
    const v = Math.max(0, Math.min(1, value))
    volume.value = v
    const el = getActiveElement()
    if (el) el.volume = v
  }

  function setSeek(value) {
    const el = getActiveElement()
    if (!el || !duration.value) return
    const time = (value / 100) * duration.value
    el.currentTime = time
    currentTime.value = time
  }

  function moveUp(index) {
    if (index <= 0 || index >= playlist.value.length) return
    const arr = playlist.value
    ;[arr[index - 1], arr[index]] = [arr[index], arr[index - 1]]
    if (currentIndex.value === index) currentIndex.value = index - 1
    else if (currentIndex.value === index - 1) currentIndex.value = index
  }

  function moveDown(index) {
    if (index < 0 || index >= playlist.value.length - 1) return
    const arr = playlist.value
    ;[arr[index], arr[index + 1]] = [arr[index + 1], arr[index]]
    if (currentIndex.value === index) currentIndex.value = index + 1
    else if (currentIndex.value === index + 1) currentIndex.value = index
  }

  function removeFromPlaylist(index) {
    if (index < 0 || index >= playlist.value.length) return
    const wasCurrent = currentIndex.value === index
    playlist.value.splice(index, 1)
    if (playlist.value.length === 0) {
      currentIndex.value = -1
      revokeCurrentObjectUrl()
      const el = getActiveElement()
      if (el) {
        el.pause()
        el.src = ''
      }
      return
    }
    if (wasCurrent) {
      currentIndex.value = Math.min(index, playlist.value.length - 1)
      loadSource()
      const el = getActiveElement()
      if (el) {
        el.volume = volume.value
        el.play().catch(() => {})
      }
    } else if (currentIndex.value > index) {
      currentIndex.value--
    }
  }

  function reorder(fromIndex, toIndex) {
    if (fromIndex === toIndex) return
    if (fromIndex < 0 || fromIndex >= playlist.value.length) return
    if (toIndex < 0 || toIndex >= playlist.value.length) return
    const currentId = currentIndex.value >= 0 ? playlist.value[currentIndex.value]?.id : null
    const [item] = playlist.value.splice(fromIndex, 1)
    playlist.value.splice(toIndex, 0, item)
    if (currentId != null) {
      const newIndex = playlist.value.findIndex((i) => i.id === currentId)
      currentIndex.value = newIndex >= 0 ? newIndex : -1
    }
  }

  function bindMediaEvents(audioEl, videoEl) {
    function updateTime() {
      const el = getActiveElement()
      if (el) {
        currentTime.value = el.currentTime
      }
    }
    function updateDuration() {
      const el = getActiveElement()
      if (el) duration.value = el.duration || 0
    }
    function onEnded() {
      isPlaying.value = false
      next()
    }
    function onPlay() {
      isPlaying.value = true
    }
    function onPause() {
      isPlaying.value = false
    }

    if (audioEl) {
      audioEl.addEventListener('timeupdate', updateTime)
      audioEl.addEventListener('loadedmetadata', updateDuration)
      audioEl.addEventListener('durationchange', updateDuration)
      audioEl.addEventListener('ended', onEnded)
      audioEl.addEventListener('play', onPlay)
      audioEl.addEventListener('pause', onPause)
    }
    if (videoEl) {
      videoEl.addEventListener('timeupdate', updateTime)
      videoEl.addEventListener('loadedmetadata', updateDuration)
      videoEl.addEventListener('durationchange', updateDuration)
      videoEl.addEventListener('ended', onEnded)
      videoEl.addEventListener('play', onPlay)
      videoEl.addEventListener('pause', onPause)
    }

    return () => {
      if (audioEl) {
        audioEl.removeEventListener('timeupdate', updateTime)
        audioEl.removeEventListener('loadedmetadata', updateDuration)
        audioEl.removeEventListener('durationchange', updateDuration)
        audioEl.removeEventListener('ended', onEnded)
        audioEl.removeEventListener('play', onPlay)
        audioEl.removeEventListener('pause', onPause)
      }
      if (videoEl) {
        videoEl.removeEventListener('timeupdate', updateTime)
        videoEl.removeEventListener('loadedmetadata', updateDuration)
        videoEl.removeEventListener('durationchange', updateDuration)
        videoEl.removeEventListener('ended', onEnded)
        videoEl.removeEventListener('play', onPlay)
        videoEl.removeEventListener('pause', onPause)
      }
    }
  }

  return {
    playlist,
    currentIndex,
    isPlaying,
    currentTime,
    duration,
    volume,
    currentObjectUrl,
    setMediaRefs,
    revokeCurrentObjectUrl,
    getCurrentItem,
    addFiles,
    loadSource,
    play,
    pause,
    stop,
    next,
    prev,
    setVolume,
    setSeek,
    moveUp,
    moveDown,
    removeFromPlaylist,
    reorder,
    bindMediaEvents,
  }
}

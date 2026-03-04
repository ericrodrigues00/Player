<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  player: { type: Object, required: true },
})

const fileInputRef = ref(null)

function onFileSelect(e) {
  const files = e.target.files
  if (files?.length) {
    props.player.addFiles(files)
  }
  e.target.value = ''
}

function triggerUpload() {
  fileInputRef.value?.click()
}

const playlist = computed(() => props.player.playlist.value)
const currentIndex = computed(() => props.player.currentIndex.value)
const hadDrag = ref(false)
const dragOverIndex = ref(null)
const lastMovedIndex = ref(null)
let lastMovedTimeout = null

function playTrack(index) {
  if (hadDrag.value) {
    hadDrag.value = false
    return
  }
  props.player.play(index)
}

function setLastMoved(index) {
  if (lastMovedTimeout) clearTimeout(lastMovedTimeout)
  lastMovedIndex.value = index
  lastMovedTimeout = setTimeout(() => {
    lastMovedIndex.value = null
    lastMovedTimeout = null
  }, 2000)
}

function onMoveUp(index) {
  props.player.moveUp(index)
  setLastMoved(index - 1)
}

function onMoveDown(index) {
  props.player.moveDown(index)
  setLastMoved(index + 1)
}

function onRemove(index) {
  if (lastMovedTimeout) clearTimeout(lastMovedTimeout)
  lastMovedIndex.value = null
  props.player.removeFromPlaylist(index)
}

function onDragStart(e, index) {
  e.dataTransfer.setData('text/plain', String(index))
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.dropEffect = 'move'
}

function onDragOver(e, index) {
  e.preventDefault()
  e.dataTransfer.dropEffect = 'move'
  dragOverIndex.value = index
}

function onDragLeave() {
  dragOverIndex.value = null
}

function onDrop(e, toIndex) {
  e.preventDefault()
  dragOverIndex.value = null
  const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10)
  if (Number.isNaN(fromIndex) || fromIndex === toIndex) return
  props.player.reorder(fromIndex, toIndex)
  hadDrag.value = true
}

function onDragEnd() {
  dragOverIndex.value = null
}
</script>

<template>
  <div class="window playlist-window">
    <div class="title-bar title-bar-static">
      <div class="title-bar-text">Playlist</div>
    </div>
    <div class="window-body playlist-body">
      <ul class="playlist-list">
        <li
          v-for="(item, index) in playlist"
          :key="item.id"
          class="playlist-item"
          :class="{
            active: index === currentIndex,
            'drag-over': dragOverIndex === index,
            'last-moved': lastMovedIndex === index,
          }"
          draggable="true"
          @click="playTrack(index)"
          @dragstart="onDragStart($event, index)"
          @dragover="onDragOver($event, index)"
          @dragleave="onDragLeave"
          @drop="onDrop($event, index)"
          @dragend="onDragEnd"
        >
          <span class="item-icon">{{ item.type === 'video' ? '🎬' : '♪' }}</span>
          <span class="item-name">{{ item.name }}</span>
          <div class="item-actions" @click.stop>
            <button
              type="button"
              class="action-btn"
              title="Move up"
              aria-label="Move up"
              :disabled="index === 0"
              @click="onMoveUp(index)"
            >▲</button>
            <button
              type="button"
              class="action-btn"
              title="Move down"
              aria-label="Move down"
              :disabled="index === playlist.length - 1"
              @click="onMoveDown(index)"
            >▼</button>
            <button
              type="button"
              class="action-btn action-btn-remove"
              title="Remove from playlist"
              aria-label="Remove"
              @click="onRemove(index)"
            >✕</button>
          </div>
        </li>
        <li v-if="!playlist.length" class="playlist-empty">
          No files. Click Upload below.
        </li>
      </ul>
      <div class="playlist-upload">
        <button type="button" class="upload-tracks-btn" @click="triggerUpload">Upload Tracks</button>
        <input
          ref="fileInputRef"
          type="file"
          multiple
          accept=".mp3,.mp4"
          class="file-input-hidden"
          @change="onFileSelect"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.playlist-window {
  width: min(380px, 85vw);
  min-width: 280px;
}

.playlist-body {
  padding: clamp(8px, 1.2vw, 12px);
  max-height: min(400px, 55vh);
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.playlist-list {
  margin: 0;
  padding: 4px 12px 4px 4px;
  list-style: none;
  overflow-y: auto;
  overflow-x: hidden;
  flex: 1;
  min-height: 0;
}

.playlist-item {
  padding: clamp(6px, 1vw, 10px) clamp(8px, 1.2vw, 12px);
  padding-right: 4px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid transparent;
  margin-bottom: 2px;
  min-height: 36px;
  box-sizing: border-box;
}

.playlist-item.active {
  background: rgba(0, 212, 255, 0.4);
  color: #000;
  border-color: #0088aa;
  box-shadow: 0 0 10px rgba(0, 212, 255, 0.3);
}

.playlist-item.active .item-name {
  font-weight: 700;
  color: #000;
  text-shadow: 0 0 1px rgba(255, 255, 255, 0.8);
}

.playlist-item.last-moved {
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.4);
  border-color: rgba(0, 212, 255, 0.5);
}

.playlist-item.drag-over {
  border-color: #00d4ff;
  background: rgba(0, 212, 255, 0.25);
  box-shadow: inset 0 0 0 2px rgba(0, 212, 255, 0.5);
}

.playlist-item[draggable="true"] {
  cursor: pointer;
}

.item-icon {
  font-size: 14px;
  flex-shrink: 0;
}

.item-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: clamp(12px, 1.2vw, 14px);
  margin-right: 8px;
  min-width: 0;
}

.item-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.action-btn {
  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  line-height: 1;
  cursor: pointer;
  border: 1px solid #808080;
  background: linear-gradient(180deg, #e4e4e4 0%, #c0c0c0 100%);
  color: #333;
  box-shadow: 1px 1px 0 #fff;
}

.action-btn:hover:not(:disabled) {
  background: linear-gradient(180deg, #f0f0f0 0%, #d0d0d0 100%);
}

.action-btn:active:not(:disabled) {
  box-shadow: inset 1px 1px 2px rgba(0, 0, 0, 0.2);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn-remove {
  font-size: 11px;
  color: #a00;
}

.action-btn-remove:hover {
  color: #c00;
  background: linear-gradient(180deg, #ffd0d0 0%, #f0a0a0 100%);
}

.playlist-empty {
  padding: clamp(12px, 1.5vw, 16px);
  color: #606060;
  font-size: clamp(12px, 1.2vw, 14px);
}

.playlist-upload {
  margin-top: auto;
  padding-top: 10px;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
}

.upload-tracks-btn {
  padding: 8px 16px;
  font-size: 13px;
}

.file-input-hidden {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  pointer-events: none;
}
</style>

<script setup lang="ts">
// Pure presentational: app title + subtitle shown before file load
</script>

<template>
  <div class="landing-title">
    <h1>JSON Visualizer</h1>
    <div class="subtitle">Inspect, search and edit local JSON files</div>
  </div>
</template>

<style scoped>
.landing-title {
  margin: 34px 16px 2px;
  text-align: center;
}
.landing-title h1 {
  font-size: 28px;
  line-height: 1.2;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: 0.02em;
}
.subtitle {
  margin-top: 6px;
  font-size: 12px;
  color: var(--color-text-tertiary);
}
</style>

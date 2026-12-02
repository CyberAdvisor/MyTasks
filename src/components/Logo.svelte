<!-- The app logo (design doc Part 5: FR-V.5): a white fist, outlined in blue,
     gripping a yellow check, on a navy tile. It is public/favicon.svg itself,
     the file every app icon is made from, shown as an image so the drawing
     lives in one place; it looks the same in Light and Dark. -->
<script lang="ts">
  let { size = 32 }: { size?: number } = $props();
  const src = `${import.meta.env.BASE_URL}favicon.svg`;
</script>

<img {src} width={size} height={size} alt="My Tasks logo" />

<style>
  img { display: block; flex: none; }
</style>

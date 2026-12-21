<!-- The flower of the app's icon, seen from above. It takes the colour of the text around it. -->
<svg viewBox="-200 -200 400 400" aria-hidden="true">
  {#each [0, 45, 90, 135, 180, 225, 270, 315] as turn (turn)}
    <path transform="rotate({turn})" d="M0-60C26-100 26-150 0-190C-26-150-26-100 0-60Z" />
  {/each}
  <circle r="34" />
</svg>

<style>
  svg { fill: currentColor; }
</style>

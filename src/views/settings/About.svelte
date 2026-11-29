<!--
  Settings › About My Tasks: links to the website's pages, each in a new tab.
-->
<script lang="ts">
  import SiteLink from '../../components/SiteLink.svelte';
  import { COMMUNITY } from '../../lib/website';
</script>

<section aria-labelledby="about-heading">
  <h2 id="about-heading">About My Tasks</h2>
  <p class="help">Each opens in a new tab.</p>
  <ul class="about">
    <li><SiteLink page="home">Website</SiteLink></li>
    <li><SiteLink page="guide">Guide</SiteLink></li>
    <li><SiteLink page="book">The book: My Tasks, Your Way</SiteLink></li>
    <li><SiteLink page="limitations">Risks and limitations</SiteLink></li>
    <li><SiteLink page="privacy">Privacy</SiteLink></li>
    <li><SiteLink page="security">Security</SiteLink></li>
    <li><a href={COMMUNITY} target="_blank" rel="noopener noreferrer">Help and community (r/mytasksfyi)</a></li>
  </ul>
</section>

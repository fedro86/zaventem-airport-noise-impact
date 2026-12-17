<script setup lang="ts">
/**
 * Sample: a reading page. The type scale from src/foundations/typography.css (display title,
 * large lead, body at --text-md, --leading-normal), a reading measure (68ch),
 * a meta line with UAvatar and UBadge, and a UAlert as the callout.
 */
import { article, articleCrumbs } from '../mocks/catalogue'
</script>

<template>
  <article class="sample-reading">
    <UBreadcrumb :items="articleCrumbs" />
    <header class="sample-reading__header">
      <UBadge color="accent" variant="soft" :label="article.section" />
      <h1 class="sample-reading__title">{{ article.title }}</h1>
      <p class="sample-reading__lead">{{ article.lead }}</p>
      <div class="ds-row sample-reading__meta">
        <UAvatar :alt="article.author" size="sm" />
        <span>{{ article.author }}</span>
        <span aria-hidden="true">·</span>
        <time>{{ article.date }}</time>
        <span aria-hidden="true">·</span>
        <span>{{ article.minutes }} min read</span>
      </div>
    </header>

    <p v-for="paragraph in article.paragraphs" :key="paragraph">{{ paragraph }}</p>

    <h2 class="sample-reading__h2">{{ article.heading }}</h2>
    <p>{{ article.more }}</p>

    <UAlert
      color="neutral"
      variant="subtle"
      icon="i-lucide-lightbulb"
      title="Try this"
      :description="article.callout"
    />

    <figure class="sample-reading__quote">
      <blockquote>{{ article.quote }}</blockquote>
      <figcaption class="ds-muted">— {{ article.author }}</figcaption>
    </figure>

    <USeparator />
    <div class="ds-row sample-reading__end">
      <UButton color="neutral" variant="ghost" icon="i-lucide-arrow-left" label="Previous guide" />
      <UButton
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-arrow-right"
        label="Next guide"
      />
    </div>
  </article>
</template>

<style scoped>
.sample-reading {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  /* A reading measure: about 65 characters a line at the body size. */
  max-width: 68ch;
  margin: 0 auto;
  padding: var(--space-8) var(--space-6);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
}
.sample-reading p {
  margin: 0;
}
.sample-reading__header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}
.sample-reading__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: var(--text-display);
  font-weight: var(--weight-heading);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-tight);
}
.sample-reading__lead {
  font-size: var(--text-lg);
  color: var(--color-text-muted);
}
.sample-reading__meta {
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}
.sample-reading__h2 {
  margin: var(--space-4) 0 0;
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-heading);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-tight);
}
.sample-reading__quote {
  margin: var(--space-4) 0;
}
.sample-reading__quote blockquote {
  margin: 0 0 var(--space-2);
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-style: italic;
  line-height: var(--leading-tight);
}
.sample-reading__end {
  justify-content: space-between;
}
</style>

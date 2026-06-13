import ru from "./locales/ru.js?v=hero-merge-v1";

export function createI18n() {
  function t(key, params = {}) {
    const template = ru[key];
    if (template === undefined) return key;
    return template.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
  }

  function applyStaticTranslations(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((node) => {
      node.textContent = t(node.dataset.i18n);
    });
    root.querySelectorAll("[data-i18n-attr]").forEach((node) => {
      node.dataset.i18nAttr.split(",").forEach((entry) => {
        const [attribute, key] = entry.split(":");
        node.setAttribute(attribute, t(key));
      });
    });
  }

  return {
    applyStaticTranslations,
    t,
  };
}

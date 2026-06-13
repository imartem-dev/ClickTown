export function createFormatHelpers(ctx) {
  function statusName(status) {
    return status ? ctx.t(`status.${status}`) : "";
  }

  function nowSeconds() {
    return performance.now() / 1000;
  }

  function formatNumber(value) {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return `${Math.max(0, value).toFixed(value >= 10 ? 0 : 1)}`;
  }

  return {
    formatNumber,
    nowSeconds,
    statusName,
  };
}

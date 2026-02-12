export const setZoomEnabled = (enabled: boolean) => {
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) {
        if (enabled) {
            viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes, viewport-fit=cover');
        } else {
            viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
        }
    }
};

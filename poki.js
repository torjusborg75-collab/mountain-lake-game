// Optional Poki integration for the hosted build and Inspector.
window.MountainPoki = (() => {
  "use strict";
  const enabled = location.protocol !== "file:" || window.MOUNTAIN_LAKE_POKI === true ||
    /(^|\.)(poki\.com|poki-gdn\.com|poki\.dev)$/i.test(location.hostname) ||
    new URLSearchParams(location.search).get("poki") === "1";
  let sdk, loaded = false, reportedLoad = false, playing = false, reportedPlay = false, ad = false;

  function send(method) {
    try { sdk[method](); } catch (error) {}
  }

  function sync() {
    if (!sdk || !loaded) return;
    if (!reportedLoad) {
      reportedLoad = true;
      send("gameLoadingFinished");
    }
    if (playing !== reportedPlay) {
      reportedPlay = playing;
      send(playing ? "gameplayStart" : "gameplayStop");
    }
  }

  const ready = !enabled ? Promise.resolve() : new Promise(resolve => {
    const deadline = setTimeout(resolve, 4500);
    const finish = () => { clearTimeout(deadline); resolve(); };
    const script = document.createElement("script");
    script.src = "https://game-cdn.poki.com/scripts/v2/poki-sdk.js";
    script.async = true;
    script.onload = async () => {
      try {
        const api = window.PokiSDK;
        await api.init();
        sdk = api;
      } catch (error) {
        // The game is playable if the script is missing or initialization fails.
      }
      sync();
      finish();
    };
    script.onerror = finish;
    document.head.append(script);
  });

  const available = method => typeof sdk?.[method] === "function";
  async function runBreak(method, lock) {
    if (ad || !available(method)) return false;
    ad = true;
    let timer;
    try {
      lock(true);
      // Recover if the SDK never settles its ad promise.
      return (await Promise.race([
        sdk[method](),
        new Promise(resolve => { timer = setTimeout(resolve, 120000); })
      ])) === true;
    } catch (error) {
      return false;
    } finally {
      clearTimeout(timer);
      ad = false;
      lock(false);
    }
  }

  return {
    ready,
    loaded() { loaded = true; sync(); },
    playing(value) { playing = value; sync(); },
    get canReward() { return available("rewardedBreak"); },
    get canCommercial() { return available("commercialBreak"); },
    commercial(lock) { return runBreak("commercialBreak", lock); },
    rewarded(lock) { return runBreak("rewardedBreak", lock); }
  };
})();

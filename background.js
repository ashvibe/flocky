// Injects flocky.js into the active Instagram tab when the toolbar icon is clicked.
// This is the whole extension: no content script runs on its own, nothing runs in
// the background, and no host other than instagram.com is ever touched.

chrome.action.onClicked.addListener(function (tab) {
  if (!tab.id || !tab.url || tab.url.indexOf('https://www.instagram.com/') !== 0) {
    chrome.tabs.create({ url: 'https://www.instagram.com/' });
    return;
  }

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['flocky.js'],
    world: 'MAIN'
  }).catch(function (err) {
    console.error('[Flocky] injection failed', err);
  });
});

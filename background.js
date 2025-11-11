// Service Worker pour l'extension Implicite

// Gérer le clic sur l'icône de l'extension
chrome.action.onClicked.addListener((tab) => {
  // Ouvrir le panneau latéral
  chrome.sidePanel.open({ windowId: tab.windowId });
});

// Gérer l'installation de l'extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension Implicite installée avec succès');
  
  // Définir les valeurs par défaut
  chrome.storage.local.set({
    selectedColor: '#FFFF99'
  });
});

// Gérer les messages provenant d'autres scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'openSidePanel') {
    chrome.sidePanel.open({ windowId: sender.tab.windowId });
    sendResponse({ status: 'opened' });
  }
  return true;
});

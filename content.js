// Variables globales
let currentColor = '#FFFF99';
let highlightedRanges = [];

// Initialisation
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'init') {
    currentColor = request.color;
    initializeHighlighting();
    sendResponse({ status: 'initialized' });
  } else if (request.action === 'changeColor') {
    currentColor = request.color;
    sendResponse({ status: 'color changed' });
  } else if (request.action === 'getHighlightedTexts') {
    const texts = getHighlightedTexts();
    sendResponse({ texts: texts });
  } else if (request.action === 'getPageInfo') {
    const pageInfo = getPageInfoFromDocument();
    sendResponse(pageInfo);
  }
  return true;
});

// Initialiser le système de surlignage
function initializeHighlighting() {
  document.addEventListener('mouseup', handleTextSelection);
}

// Gérer la sélection de texte
function handleTextSelection() {
  const selection = window.getSelection();
  
  if (!selection || selection.isCollapsed) {
    return;
  }

  const selectedText = selection.toString().trim();
  
  if (selectedText.length === 0) {
    return;
  }

  // Créer un span pour le texte surligné
  try {
    const range = selection.getRangeAt(0);
    
    // Vérifier si la sélection n'est pas déjà surlignée
    const parentElement = range.commonAncestorContainer.parentElement;
    if (parentElement && parentElement.classList.contains('implicite-highlight')) {
      return;
    }

    // Créer le span de surlignage
    const highlightSpan = document.createElement('span');
    highlightSpan.className = 'implicite-highlight';
    highlightSpan.style.backgroundColor = currentColor;
    highlightSpan.style.padding = '2px 0';
    highlightSpan.style.borderRadius = '2px';
    highlightSpan.setAttribute('data-highlighted-text', selectedText);

    // Entourer le texte sélectionné
    try {
      range.surroundContents(highlightSpan);
      
      // Sauvegarder l'information
      highlightedRanges.push({
        text: selectedText,
        color: currentColor,
        element: highlightSpan
      });

      // Désélectionner le texte
      selection.removeAllRanges();
    } catch (e) {
      // Si surroundContents échoue (sélection complexe), utiliser une autre méthode
      const fragment = range.extractContents();
      highlightSpan.appendChild(fragment);
      range.insertNode(highlightSpan);
      
      highlightedRanges.push({
        text: selectedText,
        color: currentColor,
        element: highlightSpan
      });

      selection.removeAllRanges();
    }
  } catch (error) {
    console.error('Erreur lors du surlignage:', error);
  }
}

// Récupérer tous les textes surlignés
function getHighlightedTexts() {
  // Récupérer tous les éléments surlignés dans la page
  const highlightedElements = document.querySelectorAll('.implicite-highlight');
  const texts = [];
  
  console.log('Nombre d\'éléments fluorés trouvés:', highlightedElements.length);
  
  highlightedElements.forEach(element => {
    const text = element.textContent.trim();
    if (text && !texts.includes(text)) {
      texts.push(text);
    }
  });
  
  console.log('Textes fluorés à envoyer:', texts);
  
  return texts;
}

// Récupérer les informations de la page
function getPageInfoFromDocument() {
  const title = document.title;
  const url = window.location.href;
  const links = [];
  
  // Récupérer tous les liens dans les éléments surlignés
  const highlightedElements = document.querySelectorAll('.implicite-highlight');
  const seenUrls = new Set();
  
  highlightedElements.forEach(element => {
    // Chercher les liens à l'intérieur des éléments surlignés
    const linksInHighlight = element.querySelectorAll('a[href]');
    linksInHighlight.forEach(link => {
      const linkUrl = link.href;
      const linkText = link.textContent.trim();
      if (linkUrl && !seenUrls.has(linkUrl)) {
        seenUrls.add(linkUrl);
        links.push({ url: linkUrl, text: linkText });
      }
    });
    
    // Vérifier si l'élément lui-même est un lien
    if (element.tagName === 'A' && element.href) {
      const linkUrl = element.href;
      const linkText = element.textContent.trim();
      if (linkUrl && !seenUrls.has(linkUrl)) {
        seenUrls.add(linkUrl);
        links.push({ url: linkUrl, text: linkText });
      }
    }
  });
  
  return {
    title: title,
    url: url,
    links: links
  };
}

// Ajouter un style global pour les surlignages
const style = document.createElement('style');
style.textContent = `
  .implicite-highlight {
    cursor: pointer;
    transition: opacity 0.2s;
  }
  
  .implicite-highlight:hover {
    opacity: 0.8;
  }
`;
document.head.appendChild(style);

// Initialiser automatiquement au chargement
initializeHighlighting();

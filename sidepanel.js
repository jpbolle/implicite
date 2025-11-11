// Variables globales
let currentColor = '#FFFF99';
let highlightedTexts = [];
let currentQuestionIndex = 0;
let questions = [];
let contentScriptReady = false;

// Éléments du DOM
const colorCircles = document.querySelectorAll('.color-circle');
const simplificatorBtn = document.getElementById('simplificatorBtn');
const interrogatorBtn = document.getElementById('interrogatorBtn');
const contractorBtn = document.getElementById('contractorBtn');
const apiKeyInput = document.getElementById('apiKey');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const resultContainer = document.getElementById('resultContainer');
const resultContent = document.getElementById('resultContent');
const loadingIndicator = document.getElementById('loadingIndicator');
const apiKeySection = document.getElementById('apiKeySection');
const apiKeyHeader = document.getElementById('apiKeyHeader');
const apiKeyContent = document.getElementById('apiKeyContent');
const toggleApiKeyBtn = document.getElementById('toggleApiKey');

// Fonction pour initialiser le content script
async function initContentScript() {
  console.log('Initialisation du content script avec la couleur:', currentColor);
  await sendMessageToContentScript({
    action: 'init',
    color: currentColor
  });
}

// Charger la couleur sélectionnée et la clé API au démarrage
chrome.storage.local.get(['selectedColor', 'claudeApiKey', 'apiKeyCollapsed'], (result) => {
  if (result.selectedColor) {
    currentColor = result.selectedColor;
    // Marquer le cercle correspondant comme sélectionné
    colorCircles.forEach(circle => {
      if (circle.getAttribute('data-color') === currentColor) {
        circle.classList.add('selected');
      }
    });
  } else {
    // Sélectionner le premier cercle par défaut
    if (colorCircles.length > 0) {
      colorCircles[0].classList.add('selected');
    }
  }
  if (result.claudeApiKey) {
    apiKeyInput.value = result.claudeApiKey;
    // Si une clé API existe, replier l'accordéon par défaut
    if (result.apiKeyCollapsed !== false) {
      collapseApiKeySection();
    }
  }
  
  // Initialiser le content script APRÈS avoir chargé la couleur
  initContentScript();
});

// Gestion du changement de couleur
colorCircles.forEach(circle => {
  circle.addEventListener('click', () => {
    // Retirer la sélection de tous les cercles
    colorCircles.forEach(c => c.classList.remove('selected'));
    
    // Ajouter la sélection au cercle cliqué
    circle.classList.add('selected');
    
    // Mettre à jour la couleur courante
    currentColor = circle.getAttribute('data-color');
    chrome.storage.local.set({ selectedColor: currentColor });
    
    // Informer le content script de la nouvelle couleur
    sendMessageToContentScript({ action: 'changeColor', color: currentColor });
  });
});

// Gestion de l'accordéon de la clé API
apiKeyHeader.addEventListener('click', () => {
  toggleApiKeySection();
});

toggleApiKeyBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleApiKeySection();
});

function toggleApiKeySection() {
  const isCollapsed = apiKeyContent.classList.contains('hidden');
  if (isCollapsed) {
    expandApiKeySection();
  } else {
    collapseApiKeySection();
  }
}

function collapseApiKeySection() {
  apiKeyContent.classList.add('hidden');
  toggleApiKeyBtn.classList.add('rotated');
  apiKeySection.classList.add('collapsed');
  chrome.storage.local.set({ apiKeyCollapsed: true });
}

function expandApiKeySection() {
  apiKeyContent.classList.remove('hidden');
  toggleApiKeyBtn.classList.remove('rotated');
  apiKeySection.classList.remove('collapsed');
  chrome.storage.local.set({ apiKeyCollapsed: false });
}

// Sauvegarder la clé API
saveApiKeyBtn.addEventListener('click', () => {
  const apiKey = apiKeyInput.value.trim();
  if (apiKey) {
    chrome.storage.local.set({ claudeApiKey: apiKey }, () => {
      showMessage('Clé API sauvegardée avec succès !', 'success');
      // Replier automatiquement l'accordéon après sauvegarde
      setTimeout(() => {
        collapseApiKeySection();
      }, 1500);
    });
  } else {
    showMessage('Veuillez entrer une clé API valide.', 'error');
  }
});

// Bouton Simplificator
simplificatorBtn.addEventListener('click', async () => {
  await getHighlightedTexts();
  
  if (highlightedTexts.length === 0) {
    showMessage('Veuillez d\'abord fluorer du texte sur la page.', 'error');
    return;
  }

  const apiKey = await getApiKey();
  if (!apiKey) {
    showMessage('Veuillez d\'abord sauvegarder votre clé API Claude.', 'error');
    return;
  }

  showLoading(true);
  resultContainer.classList.add('hidden');

  try {
    const combinedText = highlightedTexts.join('\n\n');
    const simplifiedText = await callClaudeAPI(apiKey, combinedText, 'simplify');
    
    resultContent.innerHTML = `
      <div class="simplified-text">
        <h3 style="font-weight: bold; margin-bottom: 10px; font-size: 14px;">Texte Simplifié :</h3>
        <div style="line-height: 1.8;">${simplifiedText.replace(/\n/g, '<br>')}</div>
      </div>
    `;
    
    resultContainer.classList.remove('hidden');
  } catch (error) {
    showMessage('Erreur lors de la simplification : ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
});

// Bouton Interrogator
interrogatorBtn.addEventListener('click', async () => {
  await getHighlightedTexts();
  
  if (highlightedTexts.length === 0) {
    showMessage('Veuillez d\'abord fluorer du texte sur la page.', 'error');
    return;
  }

  const apiKey = await getApiKey();
  if (!apiKey) {
    showMessage('Veuillez d\'abord sauvegarder votre clé API Claude.', 'error');
    return;
  }

  showLoading(true);
  resultContainer.classList.add('hidden');

  try {
    const combinedText = highlightedTexts.join('\n\n');
    const questionsText = await callClaudeAPI(apiKey, combinedText, 'questions');
    
    // Parser les questions
    questions = parseQuestions(questionsText);
    currentQuestionIndex = 0;
    
    resultContent.innerHTML = '';
    resultContainer.classList.remove('hidden');
    
    // Afficher la première question
    displayNextQuestion();
  } catch (error) {
    showMessage('Erreur lors de la génération des questions : ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
});

// Bouton Contractor
contractorBtn.addEventListener('click', async () => {
  await getHighlightedTexts();
  
  if (highlightedTexts.length === 0) {
    showMessage('Veuillez d\'abord fluorer du texte sur la page.', 'error');
    return;
  }

  showLoading(true);

  try {
    const pageInfo = await getPageInfo();
    generateWordDocument(pageInfo);
    showMessage('Document créé et téléchargé avec succès !', 'success');
  } catch (error) {
    showMessage('Erreur lors de la création du document : ' + error.message, 'error');
  } finally {
    showLoading(false);
  }
});

// Envoyer un message au content script avec gestion d'erreur
async function sendMessageToContentScript(message, expectResponse = false) {
  return new Promise(async (resolve) => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tabs[0]) {
      console.error('Aucun onglet actif trouvé');
      resolve(null);
      return;
    }
    
    const tab = tabs[0];
    
    // Ne pas essayer d'injecter sur les pages système de Chrome
    if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      console.warn('Impossible d\'injecter le content script sur cette page');
      resolve(null);
      return;
    }
    
    try {
      chrome.tabs.sendMessage(tab.id, message, (response) => {
        if (chrome.runtime.lastError) {
          console.log('Content script non chargé, injection...');
          // Injecter le content script
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          }).then(() => {
            return chrome.scripting.insertCSS({
              target: { tabId: tab.id },
              files: ['content.css']
            });
          }).then(() => {
            // Initialiser avec la couleur actuelle
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, {
                action: 'init',
                color: currentColor
              }, () => {
                // Puis envoyer le message original
                chrome.tabs.sendMessage(tab.id, message, (response) => {
                  if (chrome.runtime.lastError) {
                    console.error('Erreur après injection:', chrome.runtime.lastError);
                    resolve(null);
                  } else {
                    contentScriptReady = true;
                    resolve(response);
                  }
                });
              });
            }, 100);
          }).catch((error) => {
            console.error('Erreur lors de l\'injection:', error);
            resolve(null);
          });
        } else {
          contentScriptReady = true;
          resolve(response);
        }
      });
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      resolve(null);
    }
  });
}

// Récupérer les textes fluorés
async function getHighlightedTexts() {
  const response = await sendMessageToContentScript({ action: 'getHighlightedTexts' }, true);
  
  if (response && response.texts && response.texts.length > 0) {
    highlightedTexts = response.texts;
    console.log('Textes fluorés récupérés:', highlightedTexts);
  } else {
    highlightedTexts = [];
  }
}

// Récupérer la clé API
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['claudeApiKey'], (result) => {
      resolve(result.claudeApiKey || null);
    });
  });
}

// Appeler l'API Claude
async function callClaudeAPI(apiKey, text, mode) {
  let prompt = '';
  
  if (mode === 'simplify') {
    prompt = `Voici des passages de texte qui ont été soulignés par un élève. Ta tâche est de simplifier ces passages pour qu'un enfant de 10 ans puisse les comprendre facilement.

Consignes importantes :
- Utilise des phrases très courtes et simples
- Choisis des mots faciles à comprendre
- Explique les concepts de manière claire et concrète
- Reste fidèle au sens original du texte

Texte à simplifier :
${text}

Donne uniquement le texte simplifié, sans introduction ni conclusion.`;
  } else if (mode === 'questions') {
    prompt = `Voici des passages de texte qui ont été soulignés par un élève. Ta tâche est de générer des questions explicites et claires sur ces passages, avec leurs réponses et des extraits du texte source qui justifient les réponses.

Consignes importantes :
- Crée 5 questions maximum
- Chaque question doit être claire et précise
- Les questions doivent porter sur les éléments essentiels du texte
- Formule les questions de manière à ce qu'on puisse y répondre en maximum 10 mots
- Pour chaque question, fournis la réponse attendue et un extrait précis du texte qui le prouve

Format STRICT à respecter (utilise exactement ce format) :
1. QUESTION: [ta question]
RÉPONSE: [réponse attendue en 10 mots max]
JUSTIFICATION: [extrait exact du texte source qui prouve la réponse]

2. QUESTION: [ta question]
RÉPONSE: [réponse attendue en 10 mots max]
JUSTIFICATION: [extrait exact du texte source qui prouve la réponse]

Texte source :
${text}

Donne uniquement les questions au format indiqué, sans introduction ni conclusion.`;
  }

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = 'Erreur API';
    try {
      const error = JSON.parse(errorText);
      errorMessage = error.error?.message || errorMessage;
    } catch (e) {
      errorMessage = errorText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();
  return data.content[0].text;
}

// Parser les questions du texte retourné
function parseQuestions(text) {
  const questions = [];
  
  // Séparer par numéros de questions
  const blocks = text.split(/\d+\.\s*QUESTION:/i).filter(block => block.trim());
  
  blocks.forEach(block => {
    const questionMatch = block.match(/^(.+?)(?:RÉPONSE:|REPONSE:)/is);
    const answerMatch = block.match(/(?:RÉPONSE:|REPONSE:)\s*(.+?)(?:JUSTIFICATION:)/is);
    const justificationMatch = block.match(/JUSTIFICATION:\s*(.+?)(?:\d+\.|$)/is);
    
    if (questionMatch && answerMatch && justificationMatch) {
      questions.push({
        question: questionMatch[1].trim(),
        answer: answerMatch[1].trim(),
        justification: justificationMatch[1].trim()
      });
    }
  });
  
  return questions;
}

// Afficher la question suivante
function displayNextQuestion() {
  if (currentQuestionIndex >= questions.length) {
    resultContent.innerHTML = `
      <div style="text-align: center; padding: 20px; background-color: #e8f5e9; border-radius: 8px;">
        <p style="font-weight: bold; color: #2e7d32; font-size: 14px;">✓ Toutes les questions ont été répondues !</p>
      </div>
    `;
    return;
  }

  const currentQ = questions[currentQuestionIndex];
  const questionDiv = document.createElement('div');
  questionDiv.className = 'question-container';
  questionDiv.innerHTML = `
    <div class="question-text">Question ${currentQuestionIndex + 1} sur ${questions.length} : ${currentQ.question}</div>
    <input type="text" class="answer-input" placeholder="Votre réponse (max 10 mots)" maxlength="200">
    <div class="word-count">Mots utilisés : <span class="count">0</span> / 10</div>
    <button class="submit-answer-btn">Valider la réponse</button>
    <div class="correction-container" style="display: none;"></div>
  `;

  // Remplacer le contenu au lieu de l'ajouter
  resultContent.innerHTML = '';
  resultContent.appendChild(questionDiv);

  const input = questionDiv.querySelector('.answer-input');
  const countSpan = questionDiv.querySelector('.count');
  const wordCountDiv = questionDiv.querySelector('.word-count');
  const submitBtn = questionDiv.querySelector('.submit-answer-btn');
  const correctionContainer = questionDiv.querySelector('.correction-container');

  // Compter les mots
  input.addEventListener('input', () => {
    const words = input.value.trim().split(/\s+/).filter(word => word.length > 0);
    const wordCount = words.length;
    countSpan.textContent = wordCount;

    if (wordCount > 10) {
      wordCountDiv.classList.add('error');
      submitBtn.disabled = true;
    } else {
      wordCountDiv.classList.remove('error');
      submitBtn.disabled = false;
    }
  });

  // Valider la réponse
  submitBtn.addEventListener('click', () => {
    const answer = input.value.trim();
    if (!answer) {
      showMessage('Veuillez entrer une réponse.', 'error');
      return;
    }

    const words = answer.split(/\s+/).filter(word => word.length > 0);
    if (words.length > 10) {
      showMessage('Votre réponse doit contenir maximum 10 mots.', 'error');
      return;
    }

    // Désactiver l'input et le bouton
    input.disabled = true;
    submitBtn.disabled = true;
    submitBtn.style.display = 'none';

    // Afficher la correction
    correctionContainer.style.display = 'block';
    correctionContainer.innerHTML = `
      <div class="correction-box">
        <div class="correction-title">📝 Correction :</div>
        <div class="correct-answer">
          <strong>Réponse attendue :</strong> ${currentQ.answer}
        </div>
        <div class="justification">
          <strong>📖 Extrait du texte :</strong>
          <em>"${currentQ.justification}"</em>
        </div>
      </div>
      <button class="next-question-btn" id="nextQuestionBtn">
        ${currentQuestionIndex + 1 < questions.length ? 'Question suivante →' : 'Terminer'}
      </button>
    `;

    // Gérer le bouton de question suivante
    const nextBtn = correctionContainer.querySelector('#nextQuestionBtn');
    nextBtn.addEventListener('click', () => {
      currentQuestionIndex++;
      displayNextQuestion();
    });
  });

  // Focus sur l'input
  input.focus();
}

// Afficher un message
function showMessage(message, type) {
  const messageDiv = document.createElement('div');
  messageDiv.className = type === 'error' ? 'error-message' : 'simplified-text';
  messageDiv.textContent = message;
  
  resultContent.innerHTML = '';
  resultContent.appendChild(messageDiv);
  resultContainer.classList.remove('hidden');

  if (type === 'success') {
    setTimeout(() => {
      resultContainer.classList.add('hidden');
    }, 3000);
  }
}

// Afficher/masquer le chargement
function showLoading(show) {
  if (show) {
    loadingIndicator.classList.remove('hidden');
  } else {
    loadingIndicator.classList.add('hidden');
  }
}

// Récupérer les informations de la page
async function getPageInfo() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tabs[0]) {
    return { title: '', url: '', links: [], highlightedTexts: highlightedTexts };
  }
  
  const response = await sendMessageToContentScript({ action: 'getPageInfo' }, true);
  
  if (!response) {
    return { 
      title: tabs[0].title || 'Sans titre', 
      url: tabs[0].url || '', 
      links: [],
      highlightedTexts: highlightedTexts
    };
  }
  
  return {
    title: response.title || tabs[0].title || 'Sans titre',
    url: response.url || tabs[0].url || '',
    links: response.links || [],
    highlightedTexts: highlightedTexts
  };
}

// Générer un document Word
function generateWordDocument(pageInfo) {
  // Créer le contenu HTML du document
  let htmlContent = `
<!DOCTYPE html>
<html xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
  <meta charset="utf-8">
  <title>${pageInfo.title}</title>
  <style>
    body {
      font-family: Verdana, Geneva, sans-serif;
      font-size: 12pt;
      line-height: 1.6;
      margin: 2cm;
    }
    h1 {
      color: #333;
      font-size: 18pt;
      font-weight: bold;
      border-bottom: 2px solid #4CAF50;
      padding-bottom: 10px;
      margin-bottom: 20px;
    }
    h2 {
      color: #555;
      font-size: 14pt;
      font-weight: bold;
      margin-top: 20px;
      margin-bottom: 10px;
    }
    .url {
      color: #666;
      font-size: 10pt;
      font-style: italic;
      margin-bottom: 20px;
    }
    .section {
      margin-bottom: 30px;
    }
    .highlight {
      background-color: #FFFF99;
      padding: 10px;
      margin: 10px 0;
      border-left: 4px solid #FFD700;
      page-break-inside: avoid;
    }
    .links {
      margin: 10px 0;
    }
    .links a {
      display: block;
      color: #2196F3;
      text-decoration: none;
      margin: 5px 0;
    }
    .links a:hover {
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(pageInfo.title)}</h1>
  <div class="url">Source : <a href="${escapeHtml(pageInfo.url)}">${escapeHtml(pageInfo.url)}</a></div>
  
  <div class="section">
    <h2>📎 Hyperliens présents dans le document</h2>
    <div class="links">
`;

  // Ajouter les hyperliens
  if (pageInfo.links && pageInfo.links.length > 0) {
    pageInfo.links.forEach(link => {
      htmlContent += `      <a href="${escapeHtml(link.url)}">${escapeHtml(link.text || link.url)}</a>\n`;
    });
  } else {
    htmlContent += `      <p>Aucun hyperlien trouvé dans le texte fluoré.</p>\n`;
  }

  htmlContent += `    </div>
  </div>
  
  <div class="section">
    <h2>✨ Passages soulignés</h2>
`;

  // Ajouter les passages soulignés
  if (pageInfo.highlightedTexts && pageInfo.highlightedTexts.length > 0) {
    pageInfo.highlightedTexts.forEach((text, index) => {
      htmlContent += `    <div class="highlight">
      <strong>Passage ${index + 1} :</strong><br>
      ${escapeHtml(text)}
    </div>\n`;
    });
  } else {
    htmlContent += `    <p>Aucun passage souligné.</p>\n`;
  }

  htmlContent += `  </div>
</body>
</html>`;

  // Créer un Blob avec le contenu HTML
  const blob = new Blob([htmlContent], { type: 'application/msword' });
  
  // Créer un lien de téléchargement
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  
  // Nom du fichier basé sur le titre de la page
  const fileName = sanitizeFileName(pageInfo.title) + '.doc';
  a.download = fileName;
  
  // Déclencher le téléchargement
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  // Libérer l'URL
  URL.revokeObjectURL(url);
}

// Échapper le HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Nettoyer le nom de fichier
function sanitizeFileName(fileName) {
  return fileName
    .replace(/[^a-z0-9]/gi, '_')
    .replace(/_+/g, '_')
    .substring(0, 50);
}
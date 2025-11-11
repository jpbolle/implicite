# Extension Chrome Implicite

Extension de navigateur Chrome pour aider les élèves à fluorer du texte et utiliser l'IA Claude pour simplifier ou générer des questions.

## Fonctionnalités

### 1. Fluorer du texte
- Choisissez parmi 6 couleurs de fluo (jaune, orange, vert, rose, gris, mauve)
- Sélectionnez du texte sur n'importe quelle page web pour le fluorer
- Le texte fluoré est sauvegardé pour les actions suivantes

### 2. Simplificator
- Simplifie les passages fluorés pour un enfant de 10 ans
- Utilise des phrases courtes et explicites
- Affiche le résultat dans le panneau latéral

### 3. Interrogator
- Génère des questions explicites sur les passages fluorés
- Chaque question nécessite une réponse de maximum 10 mots
- Les questions apparaissent une par une
- Validation de la longueur de la réponse en temps réel

## Installation

### Prérequis
- Navigateur Google Chrome ou Chromium
- Une clé API Anthropic Claude (obtenez-la sur https://console.anthropic.com/)

### Étapes d'installation

1. **Téléchargez l'extension**
   - Téléchargez tous les fichiers de l'extension dans un dossier

2. **Ouvrez Chrome et accédez aux extensions**
   - Tapez `chrome://extensions/` dans la barre d'adresse
   - Ou allez dans Menu → Plus d'outils → Extensions

3. **Activez le mode développeur**
   - Activez le bouton "Mode développeur" en haut à droite

4. **Chargez l'extension**
   - Cliquez sur "Charger l'extension non empaquetée"
   - Sélectionnez le dossier contenant les fichiers de l'extension
   - L'extension "Implicite" devrait maintenant apparaître dans votre liste

5. **Épinglez l'extension**
   - Cliquez sur l'icône puzzle dans la barre d'outils Chrome
   - Trouvez "Implicite" et cliquez sur l'icône épingle pour la garder visible

## Configuration

1. **Ajoutez votre clé API Claude**
   - Cliquez sur l'icône de l'extension pour ouvrir le panneau latéral
   - Dans la section "Clé API Claude", entrez votre clé API
   - Cliquez sur "Sauvegarder"
   - Votre clé est stockée localement et en sécurité dans votre navigateur

## Utilisation

### Fluorer du texte

1. Ouvrez une page web avec du texte
2. Cliquez sur l'icône Implicite pour ouvrir le panneau latéral
3. Choisissez une couleur de fluo dans le menu déroulant
4. Sélectionnez du texte sur la page - il sera automatiquement fluoré
5. Répétez pour fluorer plusieurs passages

### Utiliser le Simplificator

1. Après avoir fluoré du texte, cliquez sur le bouton "Simplificator"
2. L'extension envoie le texte fluoré à Claude
3. Le texte simplifié apparaît dans le panneau latéral
4. Le texte est adapté pour être compris par un enfant de 10 ans

### Utiliser l'Interrogator

1. Après avoir fluoré du texte, cliquez sur le bouton "Interrogator"
2. Des questions sont générées sur les passages fluorés
3. Les questions apparaissent une par une
4. Tapez votre réponse (maximum 10 mots)
5. Un compteur de mots vous aide à respecter la limite
6. Cliquez sur "Valider la réponse" pour passer à la question suivante

## Structure des fichiers

```
implicite/
├── manifest.json          # Configuration de l'extension
├── background.js          # Service worker
├── sidepanel.html         # Interface du panneau latéral
├── sidepanel.css          # Styles du panneau latéral
├── sidepanel.js           # Logique du panneau latéral
├── content.js             # Script pour fluorer le texte
├── content.css            # Styles pour le texte fluoré
└── README.md              # Ce fichier
```

## Notes importantes

- **Clé API** : Vous devez disposer d'une clé API Anthropic valide
- **Coût** : Les appels à l'API Claude peuvent entraîner des frais selon votre forfait
- **Sécurité** : La clé API est stockée localement dans votre navigateur
- **Permissions** : L'extension a besoin d'accéder aux onglets actifs pour fonctionner

## Polices et styles

- Police utilisée : Verdana 12px pour toute l'extension
- Les titres des boutons sont en gras
- Interface claire et adaptée aux élèves

## Dépannage

### L'extension ne se charge pas
- Vérifiez que tous les fichiers sont dans le même dossier
- Assurez-vous que le mode développeur est activé
- Rechargez l'extension depuis chrome://extensions/

### Les boutons ne fonctionnent pas
- Vérifiez que vous avez sauvegardé une clé API valide
- Assurez-vous d'avoir fluoré du texte avant de cliquer
- Consultez la console du navigateur pour les erreurs (F12)

### Le texte ne se fluoré pas
- Actualisez la page web
- Réessayez de sélectionner le texte
- Vérifiez que l'extension est active sur cette page

## Support

Pour obtenir une clé API Anthropic : https://console.anthropic.com/
Pour plus d'informations sur l'API Claude : https://docs.anthropic.com/

## Version

Version 1.0 - Novembre 2024

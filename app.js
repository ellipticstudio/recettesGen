if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.error('SW registration failed:', err);
    });
  });
}

const STORAGE_KEY = 'recettes_saved_v1';
const API_KEY_STORAGE = 'gemini_api_key';
const MODEL_STORAGE = 'gemini_model_name';

let recipes = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
let activeRecipeId = null;

// Sélecteurs DOM
const settingsPanel = document.getElementById('settings-panel');
const apiKeyInput = document.getElementById('api-key');
const modelNameInput = document.getElementById('model-name');
const instaUrlInput = document.getElementById('insta-url');
const rawTextInput = document.getElementById('raw-text');
const imageInput = document.getElementById('image-input');
const imagePreview = document.getElementById('image-preview');
const statusMsg = document.getElementById('status-msg');
const addSection = document.getElementById('add-section');
const listSection = document.getElementById('list-section');
const recipeView = document.getElementById('recipe-view');
const recipeContent = document.getElementById('recipe-content');
const recipesList = document.getElementById('recipes-list');
const recipeCount = document.getElementById('recipe-count');
const searchInput = document.getElementById('search-input');

// Initialisation
apiKeyInput.value = localStorage.getItem(API_KEY_STORAGE) || '';
modelNameInput.value = localStorage.getItem(MODEL_STORAGE) || 'gemini-2.5-flash';
renderList();

// Événements Paramètres
document.getElementById('btn-settings').addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});

document.getElementById('btn-save-settings').addEventListener('click', () => {
  localStorage.setItem(API_KEY_STORAGE, apiKeyInput.value.trim());
  localStorage.setItem(MODEL_STORAGE, modelNameInput.value.trim() || 'gemini-2.5-flash');
  settingsPanel.classList.add('hidden');
  setStatus('Paramètres enregistrés.');
});

// Aperçu des images
imageInput.addEventListener('change', () => {
  imagePreview.innerHTML = '';
  Array.from(imageInput.files).forEach(file => {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    imagePreview.appendChild(img);
  });
});

// Génération via API Gemini
document.getElementById('btn-generate').addEventListener('click', async () => {
  const apiKey = localStorage.getItem(API_KEY_STORAGE);
  const model = localStorage.getItem(MODEL_STORAGE) || 'gemini-2.5-flash';
  const rawText = rawTextInput.value.trim();
  const instaUrl = instaUrlInput.value.trim();
  const files = Array.from(imageInput.files);

  if (!apiKey) {
    settingsPanel.classList.remove('hidden');
    return setStatus('Ajoutez d’abord votre clé API Gemini dans les paramètres (⚙️).');
  }
  if (!rawText && files.length === 0) {
    return setStatus('Collez le texte du post ou ajoutez au moins une capture d’écran.');
  }

  setStatus('Analyse en cours avec Gemini...');
  try {
    const parts = [
      {
        text: `Extrais et structure cette recette Instagram en français.
Réponds UNIQUEMENT avec un objet JSON valide sans balises markdown, respectant strictement cette structure :
{
  "titre": "Nom de la recette",
  "personnes": "ex: 2 personnes",
  "temps_prep": "ex: 15 min",
  "temps_cuisson": "ex: 20 min",
  "tags": ["rapide", "végétarien"],
  "ingredients": [
    { "quantite": "200 g", "nom": "pâtes" }
  ],
  "etapes": [
    "Première étape claire...",
    "Deuxième étape claire..."
  ]
}
Texte fourni :
${rawText}`
      }
    ];

    for (const file of files) {
      const base64Data = await fileToBase64(file);
      parts.push({
        inlineData: {
          mimeType: file.type || 'image/jpeg',
          data: base64Data
        }
      });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json' }
      })
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Erreur API (${response.status}) : ${err}`);
    }

    const data = await response.json();
    const jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(jsonText);

    const newRecipe = {
      id: Date.now().toString(),
      createdAt: new Date().toLocaleDateString('fr-FR'),
      sourceUrl: instaUrl,
      ...parsed
    };

    recipes.unshift(newRecipe);
    saveRecipes();
    renderList();
    openRecipe(newRecipe.id);

    // Réinitialiser le formulaire
    instaUrlInput.value = '';
    rawTextInput.value = '';
    imageInput.value = '';
    imagePreview.innerHTML = '';
    setStatus('');
  } catch (e) {
    console.error(e);
    setStatus('Échec : ' + e.message);
  }
});

// Affichage d'une fiche
function openRecipe(id) {
  const recipe = recipes.find(r => r.id === id);
  if (!recipe) return;
  activeRecipeId = id;

  const ingredientsHtml = (recipe.ingredients || [])
    .map(ing => `<li><input type="checkbox" /> <span><strong>${escapeHtml(ing.quantite || '')}</strong> ${escapeHtml(ing.nom || '')}</span></li>`)
    .join('');

  const stepsHtml = (recipe.etapes || [])
    .map(step => `<li>${escapeHtml(step)}</li>`)
    .join('');

  const tagsHtml = (recipe.tags || [])
    .map(tag => `<span class="badge">#${escapeHtml(tag)}</span>`)
    .join('');

  recipeContent.innerHTML = `
    <h1>${escapeHtml(recipe.titre || 'Recette sans titre')}</h1>
    <div class="meta-badges">
      ${recipe.personnes ? `<span class="badge">👥 ${escapeHtml(recipe.personnes)}</span>` : ''}
      ${recipe.temps_prep ? `<span class="badge">⏱️ Prépa : ${escapeHtml(recipe.temps_prep)}</span>` : ''}
      ${recipe.temps_cuisson ? `<span class="badge">🔥 Cuisson : ${escapeHtml(recipe.temps_cuisson)}</span>` : ''}
      ${tagsHtml}
    </div>
    <h3>Ingrédients</h3>
    <ul class="ingredients-list">${ingredientsHtml}</ul>
    <h3>Préparation</h3>
    <ol class="steps-list">${stepsHtml}</ol>
    ${recipe.sourceUrl ? `<a class="source-link" href="${escapeHtml(recipe.sourceUrl)}" target="_blank" rel="noopener">Source Instagram : ${escapeHtml(recipe.sourceUrl)}</a>` : ''}
  `;

  addSection.classList.add('hidden');
  listSection.classList.add('hidden');
  recipeView.classList.remove('hidden');
}

// Boutons d'action sur la fiche
document.getElementById('btn-back').addEventListener('click', () => {
  recipeView.classList.add('hidden');
  addSection.classList.remove('hidden');
  listSection.classList.remove('hidden');
  activeRecipeId = null;
});

document.getElementById('btn-print-pdf').addEventListener('click', () => {
  window.print();
});

document.getElementById('btn-copy-jow').addEventListener('click', async () => {
  const recipe = recipes.find(r => r.id === activeRecipeId);
  if (!recipe) return;
  const listText = (recipe.ingredients || [])
    .map(i => `${i.quantite ? i.quantite + ' ' : ''}${i.nom}`.trim())
    .join('\n');
  await navigator.clipboard.writeText(`${recipe.titre}\n\n${listText}`);
  alert('Liste des ingrédients copiée ! Vous pouvez la coller dans Jow ou votre liste de courses.');
});

document.getElementById('btn-open-jow').addEventListener('click', () => {
  const recipe = recipes.find(r => r.id === activeRecipeId);
  if (!recipe) return;
  const query = encodeURIComponent(recipe.titre || '');
  window.open(`https://jow.fr/recipes/search?query=${query}`, '_blank', 'noopener');
});

document.getElementById('btn-delete-recipe').addEventListener('click', () => {
  if (!confirm('Supprimer cette fiche recette ?')) return;
  recipes = recipes.filter(r => r.id !== activeRecipeId);
  saveRecipes();
  renderList();
  document.getElementById('btn-back').click();
});

// Recherche dans le carnet
searchInput.addEventListener('input', renderList);

function renderList() {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = recipes.filter(r =>
    (r.titre || '').toLowerCase().includes(q) ||
    (r.tags || []).some(t => t.toLowerCase().includes(q))
  );
  recipeCount.textContent = recipes.length;

  if (filtered.length === 0) {
    recipesList.innerHTML = '<p style="color:#64748b;font-size:0.9rem;">Aucune recette enregistrée.</p>';
    return;
  }

  recipesList.innerHTML = filtered.map(r => `
    <div class="recipe-card" onclick="openRecipe('${r.id}')">
      <h3>${escapeHtml(r.titre)}</h3>
      <div class="recipe-meta">
        ${escapeHtml(r.personnes || '')} ${r.temps_prep ? '• ' + escapeHtml(r.temps_prep) : ''}
      </div>
    </div>
  `).join('');
}

// Export / Import JSON de sauvegarde
document.getElementById('btn-export-json').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(recipes, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mes-recettes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

document.getElementById('input-import-json').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (Array.isArray(imported)) {
      recipes = imported;
      saveRecipes();
      renderList();
      setStatus(`${imported.length} recettes importées.`);
    }
  } catch {
    setStatus('Fichier JSON invalide.');
  }
});

// Utilitaires
function saveRecipes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
}

function setStatus(msg) {
  statusMsg.textContent = msg;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[s]);
}
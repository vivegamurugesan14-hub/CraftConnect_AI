import env from '../config/env.js';

const FALLBACK_DIM = 128;

// Bilingual EN + Tamil semantic synonym clusters for deterministic fallback when ML service is offline
const SEMANTIC_CONCEPT_CLUSTERS = [
  ['bottle', 'flask', 'drinkware', 'copper', 'steel', 'reusable', 'water', 'பாட்டில்', 'தண்ணீர்', 'செம்பு'],
  ['bamboo', 'wood', 'wooden', 'cutlery', 'desk', 'organizer', 'மூங்கில்', 'மரம்'],
  ['bag', 'tote', 'jute', 'canvas', 'cotton', 'cloth', 'சணல்', 'பை', 'துணி'],
  ['paper', 'notebook', 'pen', 'stationery', 'diary', 'recycled', 'seed', 'காகிதம்', 'நோட்டு', 'பேனா'],
  ['soap', 'organic', 'herbal', 'skincare', 'ayurvedic', 'natural', 'சோப்பு', 'இயற்கை', 'மூலிகை'],
  ['terracotta', 'clay', 'pottery', 'handicraft', 'artisan', 'palm', 'craft', 'மண்பாண்டம்', 'கைவினை', 'பனை'],
  ['tea', 'coffee', 'honey', 'spice', 'food', 'snacks', 'தேநீர்', 'தேன்', 'உணவு'],
  ['box', 'packaging', 'hamper', 'gift', 'cardboard', 'wrap', 'பெட்டி', 'பரிசு', 'பேக்கேஜிங்'],
  ['eco', 'sustainable', 'green', 'biodegradable', 'zero', 'waste', 'சுற்றுச்சூழல்', 'பசுமை'],
  ['corporate', 'employee', 'conference', 'festival', 'diwali', 'annual', 'நிறுவனம்', 'பண்டிகை', 'ஊழியர்'],
];

const hashToken = (token, seed = 31) => {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

export const normalizeVector = (vec) => {
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
  if (!norm || norm === 0) return vec;
  return vec.map((v) => Number((v / norm).toFixed(6)));
};

export const cosineSimilarity = (a = [], b = []) => {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

export const buildDeterministicEmbedding = (text = '') => {
  const vec = new Array(FALLBACK_DIM).fill(0);
  const cleaned = String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim();

  if (!cleaned) return vec;

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    // Word hash projection
    const idx = hashToken(token, 17) % FALLBACK_DIM;
    vec[idx] += 1.0;

    // Character trigram projection for Tamil/morphological matching
    for (let i = 0; i <= token.length - 3; i += 1) {
      const tri = token.slice(i, i + 3);
      const triIdx = hashToken(tri, 53) % FALLBACK_DIM;
      vec[triIdx] += 0.4;
    }

    // Concept cluster boost for cross-lingual EN <-> TA alignment
    SEMANTIC_CONCEPT_CLUSTERS.forEach((cluster, clusterIdx) => {
      if (cluster.some((kw) => token.includes(kw) || kw.includes(token))) {
        const slot = clusterIdx % FALLBACK_DIM;
        vec[slot] += 2.2;
      }
    });
  }

  return normalizeVector(vec);
};

export const generateTextEmbedding = async (text, mode = 'query') => {
  const prefix = mode === 'passage' ? 'passage: ' : 'query: ';
  const prefixedText = `${prefix}${String(text || '').trim()}`;

  if (env.mlServiceUrl) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.mlServiceTimeoutMs);
    try {
      const response = await fetch(`${env.mlServiceUrl}/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texts: [prefixedText] }),
        signal: controller.signal,
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data?.embeddings?.[0]) && data.embeddings[0].length > 0) {
          return {
            embedding: data.embeddings[0],
            model: data.model || 'intfloat/multilingual-e5-small',
            usedFallback: false,
          };
        }
      }
    } catch {
      // Fallback cleanly when Python ML service is unavailable
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    embedding: buildDeterministicEmbedding(prefixedText),
    model: 'deterministic-bilingual-fallback',
    usedFallback: true,
  };
};

export const buildProductSearchableText = (product) => {
  return [
    product.name,
    product.nameTa,
    product.category,
    product.description,
    product.descriptionTa,
    product.materialComposition,
    product.sustainabilityDetails,
    ...(product.tags || []),
  ]
    .filter(Boolean)
    .join(' | ');
};

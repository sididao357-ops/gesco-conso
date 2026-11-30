import { CONFIG } from './config.js'
import { parseGesco, computeShop, bornes } from './gesco.js'

const $ = (id) => document.getElementById(id)
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR')

let SQL = null
let periode = 'mois'
let source = null // 'demo' | 'drive'
let accessToken = null
let tokenClient = null

async function getSQL() {
  if (!SQL) {
    SQL = await window.initSqlJs({ locateFile: (f) => `vendor/${f}` })
  }
  return SQL
}

// Transforme un .gesco (ArrayBuffer) en totaux d'une boutique
async function lireBoutique(arrayBuffer, nomFichier) {
  const { meta, raw } = await parseGesco(arrayBuffer)
  const sql = await getSQL()
  const db = new sql.Database(raw)
  const { du, au } = bornes(periode)
  const s = computeShop(db, du, au)
  db.close()
  if ((!s.nom || s.nom === 'Boutique') && meta.entreprise) s.nom = meta.entreprise
  s.fichier = nomFichier
  s.date_sauvegarde = meta.date || null
  return s
}

function rendreTotaux(boutiques) {
  const t = { ca: 0, benefice: 0, recette: 0, depenses: 0, benefice_net: 0, credits: 0, stock: 0, factures: 0 }
  for (const b of boutiques) for (const k of Object.keys(t)) t[k] += b[k] || 0
  const devise = boutiques[0]?.devise || 'FCFA'
  return { ...t, devise }
}

function carte(b, estTotal) {
  const d = b.devise || 'FCFA'
  const ligne = (lib, val, cls = '') => `<div class="metric ${cls}"><span class="lib">${lib}</span><span class="val">${fmt(val)} <small>${d}</small></span></div>`
  const top = (b.top && b.top.length)
    ? `<div class="top"><div class="top-t">Meilleures ventes</div>${b.top.slice(0, 5).map((p) => `<div class="top-l"><span>${escapeHtml(p.nom)}</span><b>${fmt(p.montant)}</b></div>`).join('')}</div>`
    : ''
  return `<div class="card ${estTotal ? 'total' : ''}">
    <div class="card-h">
      <div class="nom">${estTotal ? 'TOTAL ' + b.nbBoutiques + ' boutiques' : escapeHtml(b.nom)}</div>
      ${estTotal ? '' : `<div class="sub">${b.factures} factures${b.date_sauvegarde ? ' · sauvegarde du ' + b.date_sauvegarde.slice(0, 10).split('-').reverse().join('/') : ''}</div>`}
    </div>
    <div class="grid2">
      ${ligne('Chiffre d\'affaires', b.ca, 'big')}
      ${ligne('Bénéfice brut', b.benefice, 'big green')}
      ${ligne('Argent encaissé', b.recette)}
      ${ligne('Dépenses', b.depenses, 'red')}
      ${ligne('Crédits clients en cours', b.credits, 'orange')}
      ${ligne('Valeur du stock', b.stock)}
    </div>
    ${estTotal ? '' : top}
  </div>`
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
}

function rendre(boutiques) {
  if (!boutiques.length) {
    $('contenu').innerHTML = '<div class="vide">Aucune sauvegarde de boutique trouvée.</div>'
    return
  }
  boutiques.sort((a, b) => b.ca - a.ca)
  const tot = rendreTotaux(boutiques)
  tot.nbBoutiques = boutiques.length
  $('contenu').innerHTML = carte(tot, true) + '<div class="boutiques">' + boutiques.map((b) => carte(b, false)).join('') + '</div>'
}

function statut(msg, type = '') {
  $('statut').className = 'statut ' + type
  $('statut').innerHTML = msg
}

// ---------- Mode démonstration ----------
async function chargerDemo() {
  source = 'demo'
  majBoutons()
  statut('Lecture des sauvegardes de démonstration...', 'load')
  try {
    const noms = await (await fetch('demo/liste.json')).json()
    const boutiques = []
    for (const nom of noms) {
      const buf = await (await fetch('demo/' + encodeURIComponent(nom))).arrayBuffer()
      boutiques.push(await lireBoutique(buf, nom))
    }
    statut('Démonstration · ' + boutiques.length + ' boutiques (données fictives)', 'demo')
    rendre(boutiques)
  } catch (e) {
    statut('Erreur de démonstration : ' + e.message, 'err')
  }
}

// ---------- Mode Google Drive ----------
function initGoogle() {
  if (!CONFIG.CLIENT_ID) return false
  try {
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/drive.readonly',
      callback: (resp) => {
        if (resp && resp.access_token) {
          accessToken = resp.access_token
          chargerDrive()
        } else {
          statut('Connexion Google annulée.', 'err')
        }
      }
    })
    return true
  } catch {
    return false
  }
}

function connecterGoogle() {
  if (!tokenClient && !initGoogle()) {
    statut('Le tableau de bord n\'est pas encore configuré (identifiant Google manquant). Voir INSTALLATION.md.', 'err')
    return
  }
  tokenClient.requestAccessToken({ prompt: accessToken ? '' : 'consent' })
}

async function driveFetch(url) {
  const r = await fetch(url, { headers: { Authorization: 'Bearer ' + accessToken } })
  if (r.status === 401) {
    accessToken = null
    throw new Error('Session Google expirée, reconnectez-vous.')
  }
  if (!r.ok) throw new Error('Google Drive (' + r.status + ')')
  return r
}

async function chargerDrive() {
  source = 'drive'
  majBoutons()
  statut('Lecture de vos sauvegardes sur Google Drive...', 'load')
  try {
    const base = 'https://www.googleapis.com/drive/v3/files'
    const qd = encodeURIComponent(`name='${CONFIG.DOSSIER}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)
    const dossiers = (await (await driveFetch(`${base}?q=${qd}&fields=files(id)`)).json()).files || []
    if (!dossiers.length) {
      statut(`Aucun dossier « ${CONFIG.DOSSIER} » trouvé dans ce compte Google. Vérifiez que les boutiques sauvegardent bien sur ce compte.`, 'err')
      $('contenu').innerHTML = ''
      return
    }
    const parent = dossiers[0].id
    const ql = encodeURIComponent(`'${parent}' in parents and trashed=false`)
    const files = (await (await driveFetch(`${base}?q=${ql}&orderBy=modifiedTime desc&pageSize=200&fields=files(id,name,size,modifiedTime,appProperties)`)).json()).files || []
    const gesco = files.filter((f) => f.name && f.name.toLowerCase().endsWith('.gesco'))
    // On garde la "dernière version" de chaque boutique
    let dernieres = gesco.filter((f) => f.appProperties && f.appProperties.type === 'derniere')
    if (!dernieres.length) dernieres = gesco.filter((f) => /derniere version/i.test(f.name))
    if (!dernieres.length) {
      // repli : la plus récente par entreprise (via appProperties.entreprise ou le nom)
      const parBoutique = {}
      for (const f of gesco) {
        const cle = (f.appProperties && f.appProperties.entreprise) || f.name.replace(/_\d{4}-\d{2}-\d{2}.*$/, '')
        if (!parBoutique[cle]) parBoutique[cle] = f // files déjà triés par modifiedTime desc
      }
      dernieres = Object.values(parBoutique)
    }
    if (!dernieres.length) {
      statut('Dossier trouvé, mais aucune sauvegarde de boutique dedans.', 'err')
      $('contenu').innerHTML = ''
      return
    }
    const boutiques = []
    for (const f of dernieres) {
      const buf = await (await driveFetch(`${base}/${f.id}?alt=media`)).arrayBuffer()
      boutiques.push(await lireBoutique(buf, f.name))
    }
    statut(boutiques.length + ' boutiques · ' + libellePeriode() + ' · actualisé à ' + new Date().toLocaleTimeString('fr-FR').slice(0, 5), 'ok')
    rendre(boutiques)
  } catch (e) {
    statut('Erreur : ' + e.message, 'err')
  }
}

function libellePeriode() {
  return periode === 'mois' ? 'Ce mois-ci' : periode === 'annee' ? 'Cette année' : 'Depuis le début'
}

function majBoutons() {
  for (const p of ['mois', 'annee', 'tout']) $('p-' + p).classList.toggle('actif', p === periode)
}

async function rafraichir() {
  if (source === 'demo') return chargerDemo()
  if (source === 'drive' && accessToken) return chargerDrive()
  if (source === 'drive') return connecterGoogle()
}

// ---------- Démarrage ----------
window.addEventListener('DOMContentLoaded', () => {
  for (const p of ['mois', 'annee', 'tout']) {
    $('p-' + p).addEventListener('click', () => {
      periode = p
      majBoutons()
      rafraichir()
    })
  }
  $('btn-google').addEventListener('click', connecterGoogle)
  $('btn-demo').addEventListener('click', chargerDemo)
  $('btn-refresh').addEventListener('click', rafraichir)
  majBoutons()
  if (new URLSearchParams(location.search).has('demo')) chargerDemo()
})

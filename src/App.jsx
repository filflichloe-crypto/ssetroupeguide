import React, { useState, useEffect } from 'react';
import {
  Plus,
  ArrowLeft,
  Pencil,
  Trash2,
  LogIn,
  LogOut,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  FileText
} from 'lucide-react';
import { signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  onSnapshot
} from 'firebase/firestore';
import { auth, googleProvider, db } from './firebase';

const HOST_EMAIL = 'filflichloe@gmail.com';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Titre du site (modifiable par le host)
  const [siteTitle, setSiteTitle] = useState('Mon Espace');
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');

  // Données en temps réel depuis Firebase
  const [cases, setCases] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  // Navigation : null = vue principale des cases, sinon ID de la case ouverte
  const [selectedCaseId, setSelectedCaseId] = useState(null);

  // États pour ajouter / modifier une Case
  const [showNewCaseForm, setShowNewCaseForm] = useState(false);
  const [newCaseText, setNewCaseText] = useState('');
  const [editingCaseId, setEditingCaseId] = useState(null);
  const [editCaseText, setEditCaseText] = useState('');

  // États pour ajouter / modifier une Sous-case
  const [showNewSousCaseForm, setShowNewSousCaseForm] = useState(false);
  const [newSousCaseTitle, setNewSousCaseTitle] = useState('');
  const [newSousCaseContent, setNewSousCaseContent] = useState('');
  const [editingSousCaseId, setEditingSousCaseId] = useState(null);
  const [editSousCaseTitle, setEditSousCaseTitle] = useState('');
  const [editSousCaseContent, setEditSousCaseContent] = useState('');

  // Sous-cases ouvertes (pour afficher les paragraphes au clic)
  const [openSousCases, setOpenSousCases] = useState({});

  const isHost = user?.email?.toLowerCase() === HOST_EMAIL.toLowerCase();
  const selectedCase = cases.find((c) => c.id === selectedCaseId) || null;

  // 1. Écoute de l'authentification
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Écoute du titre du site en temps réel
  useEffect(() => {
    const unsubTitle = onSnapshot(
      doc(db, 'settings', 'site'),
      (snap) => {
        if (snap.exists() && snap.data().title) {
          setSiteTitle(snap.data().title);
        }
      },
      (err) => {
        console.error(err);
      }
    );
    return () => unsubTitle();
  }, []);

  // 3. Écoute de toutes les cases en temps réel
  useEffect(() => {
    const unsubCases = onSnapshot(
      collection(db, 'cases'),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
          sousCases: d.data().sousCases || []
        }));
        list.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        setCases(list);
        setLoadingData(false);
      },
      (err) => {
        console.error(err);
        setErrorMsg("Erreur de connexion à Firebase. Vérifie ta configuration dans src/firebase.js.");
        setLoadingData(false);
      }
    );
    return () => unsubCases();
  }, []);

  // Connexion / Déconnexion
  const handleLogin = async () => {
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg("Impossible de se connecter : " + err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  // Modifier le titre principal du site
  const handleSaveSiteTitle = async (e) => {
    e.preventDefault();
    if (!isHost || !titleInput.trim()) return;
    await setDoc(doc(db, 'settings', 'site'), { title: titleInput.trim() }, { merge: true });
    setEditingTitle(false);
  };

  // --- ACTIONS SUR LES CASES ---
  const handleAddCase = async (e) => {
    e.preventDefault();
    if (!isHost || !newCaseText.trim()) return;
    try {
      await addDoc(collection(db, 'cases'), {
        title: newCaseText.trim(),
        createdAt: Date.now(),
        sousCases: []
      });
      setNewCaseText('');
      setShowNewCaseForm(false);
    } catch (err) {
      setErrorMsg("Erreur lors de l'ajout : " + err.message);
    }
  };

  const handleUpdateCase = async (e) => {
    e.preventDefault();
    if (!isHost || !editingCaseId || !editCaseText.trim()) return;
    try {
      await updateDoc(doc(db, 'cases', editingCaseId), {
        title: editCaseText.trim()
      });
      setEditingCaseId(null);
      setEditCaseText('');
    } catch (err) {
      setErrorMsg("Erreur lors de la modification : " + err.message);
    }
  };

  const handleDeleteCase = async (caseId, e) => {
    e.stopPropagation();
    if (!isHost) return;
    if (!window.confirm('Supprimer cette case et toutes ses sous-cases ?')) return;
    try {
      await deleteDoc(doc(db, 'cases', caseId));
      if (selectedCaseId === caseId) setSelectedCaseId(null);
    } catch (err) {
      setErrorMsg("Erreur lors de la suppression : " + err.message);
    }
  };

  // --- ACTIONS SUR LES SOUS-CASES ---
  const handleAddSousCase = async (e) => {
    e.preventDefault();
    if (!isHost || !selectedCase || !newSousCaseTitle.trim()) return;
    const newItem = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      title: newSousCaseTitle.trim(),
      content: newSousCaseContent.trim(),
      createdAt: Date.now()
    };
    try {
      const updatedSousCases = [...selectedCase.sousCases, newItem];
      await updateDoc(doc(db, 'cases', selectedCase.id), {
        sousCases: updatedSousCases
      });
      setNewSousCaseTitle('');
      setNewSousCaseContent('');
      setShowNewSousCaseForm(false);
      setOpenSousCases((prev) => ({ ...prev, [newItem.id]: true }));
    } catch (err) {
      setErrorMsg("Erreur lors de l'ajout de la sous-case : " + err.message);
    }
  };

  const handleUpdateSousCase = async (e) => {
    e.preventDefault();
    if (!isHost || !selectedCase || !editingSousCaseId || !editSousCaseTitle.trim()) return;
    try {
      const updatedSousCases = selectedCase.sousCases.map((sc) =>
        sc.id === editingSousCaseId
          ? { ...sc, title: editSousCaseTitle.trim(), content: editSousCaseContent.trim() }
          : sc
      );
      await updateDoc(doc(db, 'cases', selectedCase.id), {
        sousCases: updatedSousCases
      });
      setEditingSousCaseId(null);
      setEditSousCaseTitle('');
      setEditSousCaseContent('');
    } catch (err) {
      setErrorMsg("Erreur lors de la modification : " + err.message);
    }
  };

  const handleDeleteSousCase = async (sousCaseId, e) => {
    e.stopPropagation();
    if (!isHost || !selectedCase) return;
    if (!window.confirm('Supprimer cette sous-case ?')) return;
    try {
      const updatedSousCases = selectedCase.sousCases.filter((sc) => sc.id !== sousCaseId);
      await updateDoc(doc(db, 'cases', selectedCase.id), {
        sousCases: updatedSousCases
      });
    } catch (err) {
      setErrorMsg("Erreur lors de la suppression : " + err.message);
    }
  };

  const toggleSousCase = (id) => {
    setOpenSousCases((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="app-container">
      {/* Barre du haut */}
      <header className="navbar">
        <div className="site-title-group">
          {editingTitle && isHost ? (
            <form onSubmit={handleSaveSiteTitle} style={{ display: 'flex', gap: '8px' }}>
              <input
                className="input-field"
                style={{ marginBottom: 0, width: '240px' }}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                autoFocus
              />
              <button type="submit" className="btn btn-primary">OK</button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingTitle(false)}
              >
                Annuler
              </button>
            </form>
          ) : (
            <>
              <h1
                className="site-title"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedCaseId(null)}
              >
                {siteTitle}
              </h1>
              {isHost && (
                <button
                  className="btn-icon"
                  title="Modifier le titre du site"
                  onClick={() => {
                    setTitleInput(siteTitle);
                    setEditingTitle(true);
                  }}
                >
                  <Pencil size={15} />
                </button>
              )}
            </>
          )}
        </div>

        <div className="host-controls">
          {!authLoading && (
            <>
              {isHost && <span className="host-badge">Mode Host</span>}
              {user && !isHost && (
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Lecture seule ({user.email})
                </span>
              )}
              {user ? (
                <button className="btn btn-ghost" onClick={handleLogout}>
                  <LogOut size={16} /> Déconnexion
                </button>
              ) : (
                <button className="btn btn-secondary" onClick={handleLogin}>
                  <LogIn size={16} /> Connexion Host
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      {loadingData ? (
        <div className="empty-state">Chargement...</div>
      ) : !selectedCase ? (
        /* ================= VUE 1 : LISTE DES CASES ================= */
        <main>
          <div className="section-header">
            <h2 style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>
              Cases ({cases.length})
            </h2>
            {isHost && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  setShowNewCaseForm(!showNewCaseForm);
                  setEditingCaseId(null);
                }}
              >
                <Plus size={18} /> Ajouter une case
              </button>
            )}
          </div>

          {/* Formulaire nouvelle case (Host uniquement) */}
          {isHost && showNewCaseForm && (
            <form className="form-card" onSubmit={handleAddCase}>
              <h3>Nouvelle case</h3>
              <input
                type="text"
                className="input-field"
                placeholder="Écris le texte de la case..."
                value={newCaseText}
                onChange={(e) => setNewCaseText(e.target.value)}
                autoFocus
                required
              />
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNewCaseForm(false)}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Enregistrer
                </button>
              </div>
            </form>
          )}

          {/* Formulaire modification d'une case (Host uniquement) */}
          {isHost && editingCaseId && (
            <form className="form-card" onSubmit={handleUpdateCase}>
              <h3>Modifier la case</h3>
              <input
                type="text"
                className="input-field"
                value={editCaseText}
                onChange={(e) => setEditCaseText(e.target.value)}
                autoFocus
                required
              />
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingCaseId(null)}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Mettre à jour
                </button>
              </div>
            </form>
          )}

          {/* Grille des cases */}
          {cases.length === 0 ? (
            <div className="empty-state">
              Aucune case pour le moment.
              {isHost && ' Clique sur "Ajouter une case" pour commencer.'}
            </div>
          ) : (
            <div className="cases-grid">
              {cases.map((item) => (
                <div
                  key={item.id}
                  className="case-card"
                  onClick={() => {
                    setSelectedCaseId(item.id);
                    setShowNewSousCaseForm(false);
                    setEditingSousCaseId(null);
                  }}
                >
                  <div className="case-card-top">
                    <div className="case-title">{item.title}</div>
                    {isHost && (
                      <div className="card-admin-actions">
                        <button
                          className="btn-icon"
                          title="Modifier"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCaseId(item.id);
                            setEditCaseText(item.title);
                            setShowNewCaseForm(false);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          className="btn-icon danger"
                          title="Supprimer"
                          onClick={(e) => handleDeleteCase(item.id, e)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="case-footer">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <FolderOpen size={15} />
                      {item.sousCases.length}{' '}
                      {item.sousCases.length > 1 ? 'sous-cases' : 'sous-case'}
                    </span>
                    <span>Ouvrir →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      ) : (
        /* ================= VUE 2 : INTÉRIEUR D'UNE CASE (SOUS-CASES) ================= */
        <main>
          <div className="back-bar">
            <button className="btn btn-secondary" onClick={() => setSelectedCaseId(null)}>
              <ArrowLeft size={17} /> Retour aux cases
            </button>
          </div>

          <div className="case-detail-header">
            <div>
              <div style={{ fontSize: '0.82rem', color: 'var(--accent)', marginBottom: '4px' }}>
                CASE SÉLECTIONNÉE
              </div>
              <h2 className="case-detail-title">{selectedCase.title}</h2>
            </div>

            {isHost && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  setShowNewSousCaseForm(!showNewSousCaseForm);
                  setEditingSousCaseId(null);
                }}
              >
                <Plus size={18} /> Ajouter une sous-case
              </button>
            )}
          </div>

          {/* Formulaire nouvelle sous-case */}
          {isHost && showNewSousCaseForm && (
            <form className="form-card" onSubmit={handleAddSousCase}>
              <h3>Nouvelle sous-case</h3>
              <input
                type="text"
                className="input-field"
                placeholder="Titre de la sous-case..."
                value={newSousCaseTitle}
                onChange={(e) => setNewSousCaseTitle(e.target.value)}
                autoFocus
                required
              />
              <textarea
                className="textarea-field"
                placeholder="Écris tes paragraphes ici..."
                value={newSousCaseContent}
                onChange={(e) => setNewSousCaseContent(e.target.value)}
              />
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowNewSousCaseForm(false)}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Enregistrer la sous-case
                </button>
              </div>
            </form>
          )}

          {/* Formulaire modification d'une sous-case */}
          {isHost && editingSousCaseId && (
            <form className="form-card" onSubmit={handleUpdateSousCase}>
              <h3>Modifier la sous-case</h3>
              <input
                type="text"
                className="input-field"
                value={editSousCaseTitle}
                onChange={(e) => setEditSousCaseTitle(e.target.value)}
                autoFocus
                required
              />
              <textarea
                className="textarea-field"
                placeholder="Écris tes paragraphes ici..."
                value={editSousCaseContent}
                onChange={(e) => setEditSousCaseContent(e.target.value)}
              />
              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setEditingSousCaseId(null)}
                >
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  Mettre à jour
                </button>
              </div>
            </form>
          )}

          {/* Liste des sous-cases */}
          {selectedCase.sousCases.length === 0 ? (
            <div className="empty-state">
              Aucune sous-case dans cette case pour le moment.
              {isHost && ' Clique sur "Ajouter une sous-case" pour en créer une.'}
            </div>
          ) : (
            <div className="sous-cases-list">
              {selectedCase.sousCases.map((sc) => {
                const isOpen = !!openSousCases[sc.id];
                return (
                  <div key={sc.id} className={`sous-case-card ${isOpen ? 'open' : ''}`}>
                    <div className="sous-case-header" onClick={() => toggleSousCase(sc.id)}>
                      <div className="sous-case-title-wrap">
                        {isOpen ? (
                          <ChevronDown size={20} color="var(--accent)" />
                        ) : (
                          <ChevronRight size={20} color="var(--text-muted)" />
                        )}
                        <FileText size={18} color="var(--accent)" />
                        <span className="sous-case-title">{sc.title}</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {isOpen ? 'Fermer' : 'Lire'}
                        </span>
                        {isHost && (
                          <div className="card-admin-actions">
                            <button
                              className="btn-icon"
                              title="Modifier"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingSousCaseId(sc.id);
                                setEditSousCaseTitle(sc.title);
                                setEditSousCaseContent(sc.content || '');
                                setShowNewSousCaseForm(false);
                              }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              className="btn-icon danger"
                              title="Supprimer"
                              onClick={(e) => handleDeleteSousCase(sc.id, e)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {isOpen && (
                      <div className="sous-case-body">
                        <div className="sous-case-paragraphs">
                          {sc.content || (
                            <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                              Aucun texte écrit dans cette sous-case.
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}
    </div>
  );
}

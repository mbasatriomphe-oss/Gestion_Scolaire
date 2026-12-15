import { request } from './api'
import type { StudentBulletin } from './bulletin-api'

export interface Page<T> {
  data: T[]
  current_page: number
  last_page: number
}

export interface Scolarite {
  eleve: { nom: string; postnom: string | null; prenom: string; matricule: string }
  ecole: string | null
  email: string | null
  communiques: { id: number; titre: string; created_at: string }[]
  notifications_non_lues: number
  inscriptions: {
    id_inscription: number
    statut: string
    montant_paye: number | string | null
    classe: { libelle: string; salle: string | null; montant_frais_annuel: number | string }
    annee_scolaire: { libelle: string }
  }[]
}

export interface Dossier {
  frais: { id_frais: number; semestre: string; montant_du: number; montant_paye: number }[]
  notes: { id_cote: number; cours: string; semestre: string; periode: string; valeur: string; maximum: number | string }[]
  paiements: { id_paiement: number; montant: number; date_paiement: string; reference_recu: string | null }[]
}

export interface Commentaire {
  id: number
  auteur: string | null
  contenu: string
  created_at: string
}

export interface Communique extends Commentaire {
  titre: string
  commentaires: number
  mentions: number
  aime: number
}

export interface NotificationEleve {
  id: number
  communique_id: number | null
  titre: string
  message: string
  created_at: string
  lu_at: string | null
}

export const espaceEleve = {
  scolarite: (signal: AbortSignal) => request<Scolarite>('/espace-eleve', { signal }),
  dossier: (id: number, signal: AbortSignal) => request<Dossier>(`/espace-eleve/inscriptions/${id}`, { signal }),
  bulletin: (id: number, signal: AbortSignal) => request<StudentBulletin>(`/espace-eleve/inscriptions/${id}/bulletin`, { signal }),
  notifications: (page: number) => request<{ non_lues: number; notifications: Page<NotificationEleve> }>(`/espace-eleve/notifications?page=${page}`),
  lireNotifications: () => request<void>('/espace-eleve/notifications/lues', { method: 'PUT' }),
}

export const communiques = {
  liste: (page: number) => request<Page<Communique>>(`/communiques?page=${page}`),
  publier: (titre: string, contenu: string) => request<{ id: number }>('/communiques', { method: 'POST', body: JSON.stringify({ titre, contenu }) }),
  supprimer: (id: number) => request<void>(`/communiques/${id}`, { method: 'DELETE' }),
  aimer: (id: number, aime: boolean) => request<void>(`/communiques/${id}/mention`, { method: 'PUT', body: JSON.stringify({ aime }) }),
  commentaires: (id: number, page: number) => request<Page<Commentaire>>(`/communiques/${id}/commentaires?page=${page}`),
  commenter: (id: number, contenu: string) => request<void>(`/communiques/${id}/commentaires`, { method: 'POST', body: JSON.stringify({ contenu }) }),
  supprimerCommentaire: (id: number, commentaire: number) => request<void>(`/communiques/${id}/commentaires/${commentaire}`, { method: 'DELETE' }),
}
'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Activity, Clock3, LogOut, RefreshCw, School, Users } from 'lucide-react'
import { Logo } from '@/components/app/logo'
import { EnvoiNotificationEcole } from '@/components/app/envoi-notification-ecole'
import { HistoriqueNotifications } from '@/components/app/historique-notifications'
import { Button } from '@/components/ui/button'
import { ApiError, clearAuthToken, getApiErrorMessage, hasAuthToken, logout, request } from '@/lib/api'
import { db } from '@/lib/store'

type Statut = 'en_attente' | 'active' | 'suspendue'
type Action = 'approuver' | 'suspendre' | 'reactiver'

interface Ecole {
  code: string
  nom: string
  statut: Statut
  utilisateurs_connectes: number | null
}

interface Registre {
  ecoles: Ecole[]
  fenetre_presence_secondes: number
}

const statuts = {
  en_attente: 'En attente',
  active: 'Active',
  suspendue: 'Suspendue',
}

const actions = {
  en_attente: { value: 'approuver', label: 'Approuver' },
  active: { value: 'suspendre', label: 'Suspendre' },
  suspendue: { value: 'reactiver', label: 'Réactiver' },
} as const

export default function AdministrationPage() {
  const router = useRouter()
  const [registre, setRegistre] = useState<Registre>()
  const [erreur, setErreur] = useState('')
  const [erreurAction, setErreurAction] = useState('')
  const [actionEnCours, setActionEnCours] = useState('')
  const [actualisation, setActualisation] = useState(0)
  const [filtre, setFiltre] = useState<'toutes' | Statut>('toutes')
  const [versionHistorique, setVersionHistorique] = useState(0)
  const lecture = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!hasAuthToken()) {
      router.replace('/')
      return
    }

    const charger = async () => {
      lecture.current?.abort()
      const controleur = new AbortController()
      lecture.current = controleur
      try {
        const donnees = await request<Registre>('/administration/ecoles', { signal: controleur.signal }, true, false)
        if (controleur.signal.aborted) return
        setRegistre(donnees)
        setErreur('')
      } catch (error) {
        if (controleur.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) {
          clearAuthToken()
          db.logout()
          router.replace('/')
          return
        }
        if (error instanceof ApiError && error.status === 403) setRegistre(undefined)
        setErreur(error instanceof ApiError && error.status === 403
          ? 'Cette page est réservée aux administrateurs de la plateforme.'
          : getApiErrorMessage(error))
      }
    }

    void charger()
    const timer = window.setInterval(charger, 15_000)
    return () => {
      window.clearInterval(timer)
      lecture.current?.abort()
    }
  }, [actualisation, router])

  async function modifier(ecole: Ecole, action: Action) {
    if (action === 'suspendre' && !window.confirm(`Suspendre « ${ecole.nom} » ? Les utilisateurs perdront l’accès à leur école.`)) return

    setActionEnCours(ecole.code)
    setErreurAction('')
    try {
      const resultat = await request<{ statut: Statut }>(`/administration/ecoles/${ecole.code}`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      })
      lecture.current?.abort()
      setRegistre((courant) => courant && ({
        ...courant,
        ecoles: courant.ecoles.map((item) => item.code === ecole.code
          ? { ...item, statut: resultat.statut, utilisateurs_connectes: 0 }
          : item),
      }))
    } catch (error) {
      setErreurAction(getApiErrorMessage(error))
    } finally {
      setActionEnCours('')
      setActualisation((valeur) => valeur + 1)
    }
  }

  async function deconnecter() {
    try {
      await logout()
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) {
        setErreurAction(getApiErrorMessage(error))
        return
      }
    }
    clearAuthToken()
    db.logout()
    router.replace('/')
  }

  const ecoles = registre?.ecoles ?? []
  const enLigne = ecoles.filter((ecole) => (ecole.utilisateurs_connectes ?? 0) > 0).length
  const totalConnectes = ecoles.reduce((total, ecole) => total + (ecole.utilisateurs_connectes ?? 0), 0)
  const presencePartielle = ecoles.some((ecole) => ecole.utilisateurs_connectes === null)
  const visibles = ecoles.filter((ecole) => filtre === 'toutes' || filtre === ecole.statut)

  return (
    <div className="min-h-svh bg-app-canvas">
      <header className="border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Logo />
          <Button variant="outline" className="bg-transparent text-inherit" onClick={() => void deconnecter()}>
            <LogOut /> Déconnexion
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-9 sm:px-8">
        <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Administration de la plateforme</h1>
        <p className="mt-2 text-sm text-muted-foreground">Gérez les demandes de création et suivez l’activité des écoles.</p>

        {erreur && <p role="alert" className="mt-5 rounded-lg border p-4 text-sm text-destructive">{erreur}</p>}
        {erreurAction && <p role="alert" className="mt-5 rounded-lg border p-4 text-sm text-destructive">{erreurAction}</p>}
        {!registre && !erreur && <p role="status" className="mt-6 text-sm text-muted-foreground">Chargement des écoles…</p>}
        {!registre && erreur && <Link className="mt-5 inline-block text-sm underline" href="/">Retour à la connexion</Link>}

        {registre && <>
          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: 'Écoles enregistrées', value: ecoles.length, icon: School },
              { label: 'Demandes en attente', value: ecoles.filter((ecole) => ecole.statut === 'en_attente').length, icon: Clock3 },
              { label: 'Écoles en ligne', value: enLigne, icon: Activity },
              { label: 'Utilisateurs connectés', value: totalConnectes, icon: Users },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-xl border bg-card p-4 sm:p-5">
                <Icon className="mb-3 size-5 text-primary" aria-hidden />
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-1 text-3xl font-semibold tabular-nums">{value.toLocaleString('fr-FR')}</p>
              </div>
            ))}
          </div>

          <EnvoiNotificationEcole
            ecoles={ecoles.filter((ecole) => ecole.statut === 'active')}
            onEnvoyee={() => setVersionHistorique((version) => version + 1)}
          />
          <HistoriqueNotifications key={versionHistorique} />
          <section className="mt-8 overflow-hidden rounded-xl border bg-card" aria-labelledby="registre-ecoles">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <h2 id="registre-ecoles" className="font-serif text-xl font-semibold">Registre des écoles</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Présence calculée sur les {registre.fenetre_presence_secondes / 60} dernières minutes.
                  {presencePartielle && ' Les totaux concernent les écoles dont la présence est disponible.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select aria-label="Filtrer par statut" className="h-9 rounded-md border bg-background px-2 text-sm" value={filtre} onChange={(event) => setFiltre(event.target.value as typeof filtre)}>
                  <option value="toutes">Tous les statuts</option>
                  <option value="en_attente">En attente</option>
                  <option value="active">Actives</option>
                  <option value="suspendue">Suspendues</option>
                </select>
                <Button variant="outline" size="icon" aria-label="Actualiser" onClick={() => setActualisation((valeur) => valeur + 1)}><RefreshCw /></Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-left text-sm">
                <thead className="border-y bg-muted/50 text-muted-foreground">
                  <tr>{['École', 'Statut', 'Présence', 'Connectés', 'Action'].map((titre) => <th scope="col" key={titre} className="px-5 py-3 font-medium">{titre}</th>)}</tr>
                </thead>
                <tbody className="divide-y">
                  {visibles.map((ecole) => (
                    <tr key={ecole.code}>
                      <th scope="row" className="px-5 py-4 text-left font-medium">{ecole.nom}<span className="mt-1 block font-mono text-xs font-normal text-muted-foreground">{ecole.code}</span></th>
                      <td className="px-5 py-4"><span className="whitespace-nowrap rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{statuts[ecole.statut]}</span></td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        {ecole.utilisateurs_connectes === null ? 'Indisponible' : ecole.utilisateurs_connectes > 0
                          ? <span className="inline-flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-emerald-500" />En ligne</span>
                          : 'Hors ligne'}
                      </td>
                      <td className="px-5 py-4 tabular-nums">{ecole.utilisateurs_connectes ?? '—'}</td>
                      <td className="px-5 py-4">
                        <Button size="sm" variant={ecole.statut === 'en_attente' ? 'default' : 'outline'} disabled={Boolean(actionEnCours)} onClick={() => void modifier(ecole, actions[ecole.statut].value)}>
                          {actionEnCours === ecole.code ? 'En cours…' : actions[ecole.statut].label}
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {visibles.length === 0 && <tr><td colSpan={5} className="px-5 py-8 text-center text-muted-foreground">Aucune école à afficher.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </>}
      </main>
    </div>
  )
}

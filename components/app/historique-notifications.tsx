'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { getApiErrorMessage, request } from '@/lib/api'

interface NotificationEnvoyee {
  id: number
  titre: string
  message: string
  envoyee_le: string
  ecoles: { code: string; nom: string }[]
}

interface PageHistorique {
  data: NotificationEnvoyee[]
  next_page_url: string | null
}

export function HistoriqueNotifications() {
  const [page, setPage] = useState(1)
  const [historique, setHistorique] = useState<PageHistorique>()
  const [erreur, setErreur] = useState('')
  const [tentative, setTentative] = useState(0)

  useEffect(() => {
    const controleur = new AbortController()
    void request<PageHistorique>(`/administration/notifications?page=${page}`, { signal: controleur.signal }, true, false)
      .then((donnees) => { if (!controleur.signal.aborted) setHistorique(donnees) })
      .catch((error: unknown) => { if (!controleur.signal.aborted) setErreur(getApiErrorMessage(error)) })
    return () => controleur.abort()
  }, [page, tentative])

  function ouvrirPage(numero: number) {
    setHistorique(undefined)
    setErreur('')
    setPage(numero)
  }

  return (
    <section aria-labelledby="historique-notifications" className="mt-6 rounded-xl border bg-card p-5">
      <h2 id="historique-notifications" className="font-serif text-xl font-semibold">Historique des notifications envoyées</h2>
      {erreur && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">{erreur}</p>
          <Button size="sm" variant="outline" onClick={() => {
            setErreur('')
            setTentative((valeur) => valeur + 1)
          }}>Réessayer</Button>
        </div>
      )}
      {!erreur && !historique && <p role="status" className="mt-4 text-sm text-muted-foreground">Chargement…</p>}
      {historique?.data.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Aucune notification envoyée.</p>}
      {historique && historique.data.length > 0 && (
        <ul className="mt-4 divide-y border-y">
          {historique.data.map((notification) => (
            <li key={notification.id}>
              <details className="py-3 text-sm">
                <summary className="cursor-pointer break-words">
                  <span className="font-medium">{notification.titre}</span>
                  <span className="ml-2 text-muted-foreground">
                    <time dateTime={notification.envoyee_le}>
                      {new Date(notification.envoyee_le).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                    </time>
                    {' · '}{notification.ecoles.length === 1 ? notification.ecoles[0].nom : `${notification.ecoles.length} écoles`}
                  </span>
                </summary>
                <p className="mt-3 whitespace-pre-wrap break-words">{notification.message}</p>
                <h3 className="mt-3 font-medium">Écoles destinataires</h3>
                {notification.ecoles.length > 0 ? (
                  <ul className="mt-1 list-inside list-disc text-muted-foreground">
                    {notification.ecoles.map((ecole) => <li key={ecole.code}>{ecole.nom} ({ecole.code})</li>)}
                  </ul>
                ) : <p className="mt-1 text-muted-foreground">Aucune école destinataire disponible.</p>}
              </details>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || historique?.next_page_url) && (
        <div className="mt-4 flex items-center justify-between gap-2">
          <Button variant="outline" disabled={page === 1} onClick={() => ouvrirPage(page - 1)}>Précédent</Button>
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <Button variant="outline" disabled={!historique?.next_page_url} onClick={() => ouvrirPage(page + 1)}>Suivant</Button>
        </div>
      )}
    </section>
  )
}

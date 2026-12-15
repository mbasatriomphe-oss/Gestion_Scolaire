'use client'

import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getApiErrorMessage, request } from '@/lib/api'

interface Notification {
  id: number
  titre: string
  message: string
  envoyee_le: string
}

interface PageNotifications {
  data: Notification[]
  next_page_url: string | null
}

export function NotificationsPlateforme() {
  const [ouvert, setOuvert] = useState(false)
  const [page, setPage] = useState(1)
  const [resultat, setResultat] = useState<PageNotifications>()
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    if (!ouvert) return

    const controleur = new AbortController()
    void request<PageNotifications>(`/notifications-plateforme?page=${page}`, { signal: controleur.signal }, true, false)
      .then((donnees) => { if (!controleur.signal.aborted) setResultat(donnees) })
      .catch((error: unknown) => { if (!controleur.signal.aborted) setErreur(getApiErrorMessage(error)) })
    return () => controleur.abort()
  }, [ouvert, page])

  function ouvrirPage(numero: number) {
    setResultat(undefined)
    setErreur('')
    setPage(numero)
  }

  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Notifications de la plateforme" onClick={() => {
        ouvrirPage(1)
        setOuvert(true)
      }}><Bell /></Button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="max-h-[85svh] overflow-y-auto">
          <DialogHeader><DialogTitle>Notifications de la plateforme</DialogTitle></DialogHeader>
          {erreur && <p role="alert" className="text-sm text-destructive">{erreur}</p>}
          {!erreur && !resultat && <p role="status" className="text-sm text-muted-foreground">Chargement…</p>}
          {resultat?.data.length === 0 && <p className="text-sm text-muted-foreground">Aucune notification reçue.</p>}
          <ul className="divide-y">
            {resultat?.data.map((notification) => (
              <li key={notification.id} className="space-y-2 py-3">
                <h3 className="break-words text-sm font-semibold">{notification.titre}</h3>
                <p className="whitespace-pre-wrap break-words text-sm">{notification.message}</p>
                <time className="text-xs text-muted-foreground" dateTime={notification.envoyee_le}>
                  {new Date(notification.envoyee_le).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                </time>
              </li>
            ))}
          </ul>
          {(page > 1 || resultat?.next_page_url) && (
            <div className="flex justify-between gap-2">
              <Button variant="outline" disabled={page === 1} onClick={() => ouvrirPage(page - 1)}>Précédent</Button>
              <Button variant="outline" disabled={!resultat?.next_page_url} onClick={() => ouvrirPage(page + 1)}>Suivant</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

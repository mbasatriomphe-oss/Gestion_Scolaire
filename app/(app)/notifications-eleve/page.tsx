'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PageHeader } from '@/components/app/page-header'
import { Pagination } from '@/components/students/pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { getApiErrorMessage } from '@/lib/api'
import { espaceEleve } from '@/lib/espace-eleve-api'
import { formatDate } from '@/lib/format'

export default function NotificationsElevePage() {
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Awaited<ReturnType<typeof espaceEleve.notifications>>>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    espaceEleve.notifications(page).then((result) => {
      if (active) setData(result)
    }).catch((reason: unknown) => {
      if (active) setError(getApiErrorMessage(reason))
    })
    return () => { active = false }
  }, [page])

  async function lireTout() {
    setBusy(true)
    setError('')
    try {
      await espaceEleve.lireNotifications()
      setData(await espaceEleve.notifications(page))
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Mes notifications" description={data ? `${data.non_lues} non lue(s)` : undefined} actions={
        <Button variant="outline" disabled={!data?.non_lues || busy} onClick={lireTout}>Tout marquer comme lu</Button>
      } />
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!data && !error && <p role="status">Chargement des notifications…</p>}
      {data?.notifications.data.length === 0 && <p className="text-muted-foreground">Vous n’avez aucune notification.</p>}
      {data?.notifications.data.map((notification) => (
        <Card key={notification.id}>
          <CardContent className="space-y-2 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{notification.titre}</h2>
              <span className="text-sm text-muted-foreground">{!notification.lu_at && 'Non lue · '}{formatDate(notification.created_at)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words text-sm">{notification.message}</p>
            <Link className="text-sm font-medium underline" href={notification.communique_id ? '/communiques' : '/espace-eleve'}>
              {notification.communique_id ? 'Voir les communiqués' : 'Voir ma scolarité'}
            </Link>
          </CardContent>
        </Card>
      ))}
      {data && <Pagination page={page} last={data.notifications.last_page} disabled={busy} onChange={(next) => {
        setData(undefined)
        setError('')
        setPage(next)
      }} />}
    </>
  )
}
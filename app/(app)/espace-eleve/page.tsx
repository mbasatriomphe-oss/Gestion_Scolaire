'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bell, BookOpen, FileText, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { StatCard } from '@/components/app/stat-card'
import { StateExamReportCard } from '@/components/reports/state-exam-report-card'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/lib/api'
import type { StudentBulletin } from '@/lib/bulletin-api'
import { espaceEleve, type Dossier, type Scolarite } from '@/lib/espace-eleve-api'
import { formatDate, formatMoney } from '@/lib/format'

export default function EspaceElevePage() {
  const [scolarite, setScolarite] = useState<Scolarite>()
  const [inscription, setInscription] = useState<number>()
  const [dossier, setDossier] = useState<Dossier>()
  const [bulletin, setBulletin] = useState<StudentBulletin>()
  const [bulletinOuvert, setBulletinOuvert] = useState(false)
  const [error, setError] = useState('')
  const [detailError, setDetailError] = useState('')
  const [bulletinError, setBulletinError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    espaceEleve.scolarite(controller.signal).then((data) => {
      setScolarite(data)
      setInscription(data.inscriptions[0]?.id_inscription)
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(reason))
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!inscription) return
    const controller = new AbortController()
    espaceEleve.dossier(inscription, controller.signal).then(setDossier).catch((reason: unknown) => {
      if (!controller.signal.aborted) setDetailError(getApiErrorMessage(reason))
    })
    return () => controller.abort()
  }, [inscription])

  useEffect(() => {
    if (!inscription || !bulletinOuvert) return
    const controller = new AbortController()
    espaceEleve.bulletin(inscription, controller.signal).then(setBulletin).catch((reason: unknown) => {
      if (!controller.signal.aborted) setBulletinError(getApiErrorMessage(reason))
    })
    return () => controller.abort()
  }, [inscription, bulletinOuvert])

  const selection = scolarite?.inscriptions.find((item) => item.id_inscription === inscription)
  const paye = dossier?.paiements.reduce((total, paiement) => total + paiement.montant, 0) ?? 0
  const frais = dossier?.frais.reduce((total, ligne) => total + ligne.montant_du, 0) ?? 0

  return (
    <>
      <div className="no-print grid gap-6">
        <PageHeader title={scolarite ? `Bonjour, ${scolarite.eleve.prenom}` : 'Ma scolarité'} description={scolarite?.ecole ?? undefined} actions={
          <>
            <Link className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted" href="/communiques"><FileText className="size-4" /> Communiqués</Link>
            <Link className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted" href="/notifications-eleve"><Bell className="size-4" /> Notifications {Boolean(scolarite?.notifications_non_lues) && <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{scolarite?.notifications_non_lues}</span>}</Link>
          </>
        } />
        {error && <p role="alert" className="text-destructive">{error}</p>}
        {!scolarite && !error && <p role="status">Chargement de votre dossier…</p>}
        {scolarite && (
          <Card>
            <CardHeader><CardTitle>{[scolarite.eleve.prenom, scolarite.eleve.postnom, scolarite.eleve.nom].filter(Boolean).join(' ')}</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="text-sm">
                <p>Matricule <strong>{scolarite.eleve.matricule}</strong></p>
                <p>{scolarite.email ?? 'Ajoutez votre e-mail dans Mon profil pour recevoir les notifications.'}</p>
              </div>
              {selection && <div className="grid gap-2">
                <Label htmlFor="inscription">Année et classe</Label>
                <select id="inscription" className="h-10 rounded-lg border bg-background px-3 text-sm" value={inscription} onChange={(e) => {
                  setDossier(undefined)
                  setDetailError('')
                  setBulletin(undefined)
                  setBulletinError('')
                  setBulletinOuvert(false)
                  setInscription(Number(e.target.value))
                }}>
                  {scolarite.inscriptions.map((item) => <option key={item.id_inscription} value={item.id_inscription}>{item.annee_scolaire.libelle} · {item.classe.libelle}</option>)}
                </select>
                <p className="text-sm text-muted-foreground">{selection.classe.salle ? `Salle ${selection.classe.salle} · ` : ''}{selection.statut === 'actif' ? 'Inscription active' : selection.statut}</p>
              </div>}
            </CardContent>
          </Card>
        )}
        {Boolean(scolarite?.communiques.length) && <Card>
          <CardHeader><CardTitle>Derniers communiqués</CardTitle></CardHeader>
          <CardContent className="divide-y text-sm">
            {scolarite?.communiques.map((annonce) => (
              <Link className="flex justify-between gap-4 py-2 hover:underline" key={annonce.id} href={`/communiques/#communique-${annonce.id}`}>
                <span>{annonce.titre}</span>
                <time className="shrink-0 text-muted-foreground">{formatDate(annonce.created_at)}</time>
              </Link>
            ))}
          </CardContent>
        </Card>}
        {scolarite && !selection && <p className="text-sm text-muted-foreground">Votre école n’a enregistré aucune inscription à votre nom.</p>}
        {selection && (
          <>
            {dossier && <section className="grid gap-4" aria-label="Situation financière">
              <h2 className="font-serif text-xl font-semibold">Situation financière</h2>
              {dossier.frais.length > 0 ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard label="Frais annuels" value={formatMoney(frais)} icon={Wallet} />
                    <StatCard label="Total versé" value={formatMoney(paye)} icon={Wallet} />
                    <StatCard label={paye > frais ? 'Trop-perçu' : 'Solde à payer'} value={formatMoney(Math.abs(frais - paye))} icon={Wallet} />
                  </div>
                  <Card>
                    <CardHeader><CardTitle>Frais par semestre</CardTitle></CardHeader>
                    <CardContent className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead><tr className="border-b text-muted-foreground">
                          <th className="py-2 pr-4">Semestre</th>
                          <th className="px-2 text-right">À régler</th>
                          <th className="px-2 text-right">Versé</th>
                          <th className="pl-2 text-right">Reste à payer</th>
                        </tr></thead>
                        <tbody>{dossier.frais.map((ligne) => (
                          <tr key={ligne.id_frais} className="border-b last:border-0">
                            <th scope="row" className="py-2 pr-4 font-medium">{ligne.semestre}</th>
                            <td className="whitespace-nowrap px-2 text-right">{formatMoney(ligne.montant_du)}</td>
                            <td className="whitespace-nowrap px-2 text-right">{formatMoney(ligne.montant_paye)}</td>
                            <td className="whitespace-nowrap pl-2 text-right">{formatMoney(Math.max(0, ligne.montant_du - ligne.montant_paye))}</td>
                          </tr>
                        ))}</tbody>
                      </table>
                    </CardContent>
                  </Card>
                </>
              ) : <p className="text-sm text-muted-foreground">Aucun frais scolaire défini pour cette inscription.</p>}
            </section>}
            {selection.statut === 'actif' && <div className="flex gap-2">
              <Button variant="outline" onClick={() => setBulletinOuvert(!bulletinOuvert)}><FileText /> {bulletinOuvert ? 'Masquer le bulletin' : 'Afficher mon bulletin'}</Button>
              {bulletinOuvert && bulletin && <Button onClick={() => window.print()}>Imprimer</Button>}
            </div>}
            {bulletinOuvert && bulletinError && <p role="alert" className="text-destructive">{bulletinError}</p>}
            {bulletinOuvert && !bulletin && !bulletinError && <p role="status">Chargement du bulletin…</p>}
            {detailError && <p role="alert" className="text-destructive">{detailError}</p>}
            {!dossier && !detailError && <p role="status">Chargement des notes et des paiements…</p>}
            {dossier && <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="size-4" /> Mes cotes</CardTitle></CardHeader>
                <CardContent className="divide-y text-sm">
                  {dossier.notes.length === 0 && <p className="text-muted-foreground">Aucune note enregistrée.</p>}
                  {dossier.notes.map((note) => <div className="flex justify-between gap-4 py-2" key={note.id_cote}><span>{note.cours}<small className="block text-muted-foreground">{note.semestre} · {note.periode}</small></span><strong>{Number(note.valeur)} / {Number(note.maximum)}</strong></div>)}
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Mes paiements</CardTitle></CardHeader>
                <CardContent className="divide-y text-sm">
                  {dossier.paiements.length === 0 && <p className="text-muted-foreground">Aucun paiement enregistré.</p>}
                  {dossier.paiements.map((paiement) => <div className="flex justify-between gap-4 py-2" key={paiement.id_paiement}><span>{formatDate(paiement.date_paiement)}<small className="block text-muted-foreground">{paiement.reference_recu ?? 'Paiement scolaire'}</small></span><strong>{formatMoney(paiement.montant)}</strong></div>)}
                </CardContent>
              </Card>
            </div>}
          </>
        )}
      </div>
      {bulletinOuvert && bulletin && <StateExamReportCard report={bulletin} />}
    </>
  )
}
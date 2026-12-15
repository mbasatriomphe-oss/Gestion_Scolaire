'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { MessageSquare, ThumbsUp, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { Pagination } from '@/components/students/pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api'
import { communiques, type Commentaire, type Communique, type Page } from '@/lib/espace-eleve-api'
import { formatDate } from '@/lib/format'
import { useCurrentUser } from '@/lib/store'

function Discussion({ annonce, admin, onCount }: { annonce: Communique; admin: boolean; onCount: (delta: number) => void }) {
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [items, setItems] = useState<Page<Commentaire>>()
  const [contenu, setContenu] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    communiques.commentaires(annonce.id, page).then((result) => {
      if (!active) return
      if (result.last_page < page) setPage(result.last_page)
      else setItems(result)
    }).catch((reason: unknown) => {
      if (active) setError(getApiErrorMessage(reason))
    })
    return () => { active = false }
  }, [annonce.id, page, version])

  async function modifier(event: FormEvent | null, commentaire?: number) {
    event?.preventDefault()
    if (commentaire === undefined && !contenu.trim()) return
    setBusy(true)
    setError('')
    try {
      if (commentaire === undefined) {
        await communiques.commenter(annonce.id, contenu.trim())
        setContenu('')
        setPage(1)
        onCount(1)
      } else {
        await communiques.supprimerCommentaire(annonce.id, commentaire)
        onCount(-1)
      }
      setVersion((value) => value + 1)
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-4 border-t pt-4">
      <form className="grid gap-2" onSubmit={modifier}>
        <Label htmlFor={`commentaire-${annonce.id}`}>Votre commentaire</Label>
        <Textarea id={`commentaire-${annonce.id}`} rows={2} required maxLength={1000} value={contenu} onChange={(event) => setContenu(event.target.value)} />
        <Button type="submit" size="sm" className="justify-self-end" disabled={busy || !contenu.trim()}>Commenter</Button>
      </form>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p role="status" className="text-sm">Chargement des commentaires…</p>}
      {items?.data.length === 0 && <p className="text-sm text-muted-foreground">Aucun commentaire.</p>}
      {items?.data.map((commentaire) => (
        <div key={commentaire.id} className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
          <div className="flex flex-wrap items-center gap-x-2">
            <strong>{commentaire.auteur ?? 'Compte supprimé'}</strong>
            <span className="text-xs text-muted-foreground">{formatDate(commentaire.created_at)}</span>
            {admin && <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Supprimer le commentaire" disabled={busy} onClick={() => modifier(null, commentaire.id)}><Trash2 /></Button>}
          </div>
          <p className="whitespace-pre-wrap break-words">{commentaire.contenu}</p>
        </div>
      ))}
      {items && <Pagination page={page} last={items.last_page} disabled={busy} onChange={setPage} />}
    </div>
  )
}

function CarteCommunique({ annonce, admin, onDelete }: { annonce: Communique; admin: boolean; onDelete: () => void }) {
  const [visible, setVisible] = useState(false)
  const [aime, setAime] = useState(Boolean(Number(annonce.aime)))
  const [mentions, setMentions] = useState(Number(annonce.mentions))
  const [commentaires, setCommentaires] = useState(Number(annonce.commentaires))
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')

  async function executerAction(action: 'aimer' | 'supprimer') {
    setBusy(true)
    setError('')
    try {
      if (action === 'aimer') {
        await communiques.aimer(annonce.id, !aime)
        setAime(!aime)
        setMentions((value) => value + (aime ? -1 : 1))
      } else {
        await communiques.supprimer(annonce.id)
        onDelete()
      }
    } catch (reason) {
      setError(getApiErrorMessage(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card id={`communique-${annonce.id}`} className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{annonce.titre}</CardTitle>
        <p className="text-sm text-muted-foreground">{annonce.auteur ?? 'Administration'} · {formatDate(annonce.created_at)}</p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{annonce.contenu}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant={aime ? 'default' : 'outline'} size="sm" aria-pressed={aime} disabled={busy} onClick={() => executerAction('aimer')}><ThumbsUp /> J’aime · {mentions}</Button>
          <Button variant="outline" size="sm" aria-expanded={visible} onClick={() => setVisible(!visible)}><MessageSquare /> Commentaires · {commentaires}</Button>
          {admin && <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirm(!confirm)}><Trash2 /> Supprimer</Button>}
        </div>
        {confirm && <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>Supprimer ce communiqué et ses commentaires ?</span>
          <Button variant="destructive" size="sm" disabled={busy} onClick={() => executerAction('supprimer')}>Confirmer</Button>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirm(false)}>Annuler</Button>
        </div>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {visible && <Discussion annonce={annonce} admin={admin} onCount={(delta) => setCommentaires((value) => Math.max(0, value + delta))} />}
      </CardContent>
    </Card>
  )
}

export default function CommuniquesPage() {
  const admin = useCurrentUser()?.role === 'admin'
  const [items, setItems] = useState<Page<Communique>>()
  const [page, setPage] = useState(1)
  const [version, setVersion] = useState(0)
  const [titre, setTitre] = useState('')
  const [contenu, setContenu] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')
  const [publishError, setPublishError] = useState('')

  useEffect(() => {
    let active = true
    setError('')
    communiques.liste(page).then((result) => {
      if (!active) return
      if (result.last_page < page) setPage(result.last_page)
      else setItems(result)
    }).catch((reason: unknown) => {
      if (active) setError(getApiErrorMessage(reason))
    })
    return () => { active = false }
  }, [page, version])

  async function publier(event: FormEvent) {
    event.preventDefault()
    if (!titre.trim() || !contenu.trim()) return
    setPublishing(true)
    setPublishError('')
    try {
      await communiques.publier(titre.trim(), contenu.trim())
      setTitre('')
      setContenu('')
      setPage(1)
      setVersion((value) => value + 1)
    } catch (reason) {
      setPublishError(getApiErrorMessage(reason))
    } finally {
      setPublishing(false)
    }
  }

  return (
    <>
      <PageHeader title="Communiqués de l’école" />
      {admin && <Card>
        <CardHeader><CardTitle>Nouveau communiqué</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3" onSubmit={publier}>
            <Label htmlFor="titre">Titre</Label>
            <Input id="titre" required maxLength={150} value={titre} onChange={(event) => setTitre(event.target.value)} />
            <Label htmlFor="contenu">Message</Label>
            <Textarea id="contenu" required rows={4} maxLength={5000} value={contenu} onChange={(event) => setContenu(event.target.value)} />
            {publishError && <p role="alert" className="text-sm text-destructive">{publishError}</p>}
            <Button className="justify-self-end" type="submit" disabled={publishing || !titre.trim() || !contenu.trim()}>{publishing ? 'Publication…' : 'Publier aux élèves'}</Button>
          </form>
        </CardContent>
      </Card>}
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {!items && !error && <p role="status">Chargement des communiqués…</p>}
      {items?.data.length === 0 && <p className="text-muted-foreground">Aucun communiqué publié.</p>}
      {items?.data.map((annonce) => <CarteCommunique key={annonce.id} annonce={annonce} admin={admin} onDelete={() => setVersion((value) => value + 1)} />)}
      {items && <Pagination page={page} last={items.last_page} onChange={(next) => {
        setItems(undefined)
        setPage(next)
      }} />}
    </>
  )
}
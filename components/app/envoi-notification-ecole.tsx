'use client'

import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage, request } from '@/lib/api'

export function EnvoiNotificationEcole({ ecoles, onEnvoyee }: {
  ecoles: { code: string; nom: string }[]
  onEnvoyee: () => void
}) {
  const [destination, setDestination] = useState('')
  const [titre, setTitre] = useState('')
  const [message, setMessage] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState('')
  const destinataireValide = destination === 'toutes' || ecoles.some((ecole) => ecole.code === destination)

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!destinataireValide || !titre.trim() || !message.trim() || envoi) return
    if (destination === 'toutes' && !window.confirm(`Envoyer cette notification aux ${ecoles.length} écoles actives ?`)) return

    setEnvoi(true)
    setErreur('')
    try {
      const { ecoles_destinataires } = await request<{ ecoles_destinataires: number }>('/administration/notifications', {
        method: 'POST',
        body: JSON.stringify({
          destination: destination === 'toutes' ? 'toutes' : 'ecole',
          code_ecole: destination === 'toutes' ? undefined : destination,
          titre: titre.trim(),
          message: message.trim(),
        }),
      })
      setDestination('')
      setTitre('')
      setMessage('')
      onEnvoyee()
      toast.success(ecoles_destinataires === 1 ? 'Notification envoyée à 1 école.' : `Notification envoyée à ${ecoles_destinataires} écoles.`)
    } catch (error) {
      setErreur(getApiErrorMessage(error))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <section className="mt-8 rounded-xl border bg-card p-5" aria-labelledby="envoi-notification">
      <h2 id="envoi-notification" className="font-serif text-xl font-semibold">Envoyer une notification</h2>
      <p className="mt-1 text-sm text-muted-foreground">Le message apparaît dans la cloche des administrateurs des écoles destinataires.</p>
      {ecoles.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Aucune école active ne peut recevoir de notification.</p> : (
        <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={envoyer}>
          <div className="grid gap-2">
            <Label htmlFor="notification-destination">Destinataire</Label>
            <select id="notification-destination" required className="h-9 rounded-md border bg-background px-2 text-sm" value={destinataireValide ? destination : ''} onChange={(e) => setDestination(e.target.value)}>
              <option value="">Choisir un destinataire</option>
              <option value="toutes">Toutes les écoles actives ({ecoles.length})</option>
              {ecoles.map((ecole) => <option key={ecole.code} value={ecole.code}>{ecole.nom} ({ecole.code})</option>)}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="notification-titre">Titre</Label>
            <Input id="notification-titre" required maxLength={150} value={titre} onChange={(e) => setTitre(e.target.value)} />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="notification-message">Message</Label>
            <Textarea id="notification-message" required rows={4} maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          {erreur && <p role="alert" className="text-sm text-destructive sm:col-span-2">{erreur}</p>}
          <Button type="submit" className="justify-self-start" disabled={envoi || !destinataireValide || !titre.trim() || !message.trim()}>
            <Send /> {envoi ? 'Envoi en cours…' : 'Envoyer'}
          </Button>
        </form>
      )}
    </section>
  )
}

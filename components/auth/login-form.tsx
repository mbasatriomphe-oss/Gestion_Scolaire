'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createSchool, getApiErrorMessage, getSchoolCode, login } from '@/lib/api'
import { db } from '@/lib/store'

export function LoginForm() {
  const router = useRouter()
  const [step, setStep] = useState<'login' | 'school' | 'admin'>('login')
  const [schoolCode, setSchoolCode] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [adminName, setAdminName] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [created, setCreated] = useState(false)
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setSchoolCode(getSchoolCode())
  }, [])

  const register = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (step === 'school') {
      if (!schoolName.trim()) return setError("Saisissez le nom de l’école.")
      setStep('admin')
      return
    }
    if (password !== confirmation) return setError('Les mots de passe doivent être identiques.')

    setLoading(true)
    try {
      const school = await createSchool({
        nom_ecole: schoolName.trim(),
        nom_complet: adminName.trim(),
        login: identifier.trim(),
        mot_de_passe: password,
        mot_de_passe_confirmation: confirmation,
      })
      setSchoolCode(school.code)
      setPassword('')
      setConfirmation('')
      setCreated(true)
      setStep('login')
    } catch (registrationError) {
      setError(getApiErrorMessage(registrationError))
    } finally {
      setLoading(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (!identifier.trim()) return setError('Veuillez saisir votre matricule, e-mail ou identifiant.')
    if (!password) return setError('Veuillez saisir votre mot de passe.')
    setLoading(true)

    try {
      const user = await login(identifier, password, schoolCode.trim().toLowerCase())
      db.loginWithUser(user)
      toast.success(`Bienvenue, ${user.name}`)
      router.push(user.platformAdmin ? '/administration' : user.role === 'eleve' ? '/espace-eleve' : '/tableau-de-bord')
    } catch (loginError) {
      setError(getApiErrorMessage(loginError))
    } finally {
      setLoading(false)
    }
  }

  if (step !== 'login') {
    return (
      <form onSubmit={register} className="flex flex-col gap-4">
        <h1 className="font-serif text-3xl font-semibold">
          {step === 'school' ? 'Créer une école' : 'Créer le super administrateur'}
        </h1>
        {step === 'school' ? (
          <div className="grid gap-1.5">
            <Label htmlFor="school-name">Nom de l’école</Label>
            <Input id="school-name" required maxLength={150} value={schoolName} onChange={(e) => setSchoolName(e.target.value)} />
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{schoolName}</p>
            <div className="grid gap-1.5">
              <Label htmlFor="admin-name">Nom complet</Label>
              <Input id="admin-name" required maxLength={150} value={adminName} onChange={(e) => setAdminName(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="admin-login">Identifiant</Label>
              <Input id="admin-login" autoComplete="username" required maxLength={50} value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="admin-password">Mot de passe</Label>
              <Input id="admin-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="confirmation">Confirmer le mot de passe</Label>
              <Input id="confirmation" type="password" autoComplete="new-password" required value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
            </div>
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={loading}>
          {step === 'school' ? 'Continuer' : loading ? 'Création en cours…' : 'Créer l’école et le compte'}
        </Button>
        <Button type="button" variant="ghost" disabled={loading} onClick={() => {
          setError('')
          setStep(step === 'school' ? 'login' : 'school')
          if (step === 'school') {
            setPassword('')
            setConfirmation('')
          }
        }}>Retour</Button>
      </form>
    )
  }

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-3 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Connexion</h1>
        <p className="text-sm text-muted-foreground">Accédez à votre espace de gestion scolaire.</p>
      </div>

      {created && (
        <p role="status" className="text-sm">
          La demande pour {schoolName} est en attente d’approbation. Conservez le code de l’école pour vous connecter après validation.
        </p>
      )}
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor="school-code">Code de l’école</Label>
          <Input id="school-code" autoComplete="off" value={schoolCode} onChange={(e) => setSchoolCode(e.target.value)} />
          <p className="text-xs text-muted-foreground">Pour l’administration de la plateforme, laissez ce champ vide.</p>
          <p className="text-xs text-muted-foreground">Pour une installation antérieure, laissez ce champ vide.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="identifier">Matricule, e-mail ou identifiant</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="identifier" type="text" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="ELV-000123 ou vous@scolaris.edu" className="h-11 pl-10" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Mot de passe</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="h-11 pr-10 pl-10" />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive animate-in fade-in">
            {error}
          </p>
        )}
        <Button type="submit" disabled={loading} className="h-11 text-sm">
          {loading ? <Loader2 className="animate-spin" /> : null}
          Se connecter
          {!loading && <ArrowRight data-icon="inline-end" />}
        </Button>
      </form>
      <Button type="button" variant="outline" disabled={loading} onClick={() => {
        setError('')
        setCreated(false)
        setSchoolName('')
        setAdminName('')
        setIdentifier('')
        setConfirmation('')
        setPassword('')
        setStep('school')
      }}>Créer une école</Button>
    </div>
  )
}

import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
] as const
export type Lang = (typeof LANGS)[number]['code']
type Dict = Record<string, string>

const en: Dict = {
  'app.title': 'TIPS Football assessment',
  'common.loading': 'Loading…',
  'common.signOut': 'Sign out',
  'common.language': 'Language',
  'login.email': 'Email address',
  'login.send': 'Send sign-in link',
  'login.sent': 'If this email address has been invited, you will receive a sign-in link shortly. Check your spam folder too.',
  'login.error': 'Something went wrong. Please try again later.',
  'login.inviteOnly': 'Access by invitation from the club only.',
  'role.admin': 'Admin',
  'role.coach': 'Coach',
  'role.tc': 'Technical committee',
  'app.noProfile': 'No profile found. Please contact the admin.',
  'nav.scores': 'Scores',
  'nav.admin': 'Admin',
  'scores.team': 'Team',
  'scores.readOnly': 'You have read-only access to this team.',
  'scores.noTeam': 'You have not been assigned to a team yet. Ask the admin to link you to a team.',
  'scores.noPlayers': 'This team has no players yet.',
  'scores.tapName': 'Tap a name to open that player.',
  'scores.strength': 'Strength',
  'scores.focus': 'Focus point',
  'scores.teamAverage': 'Team average',
  'scores.teamSeason': 'Team average over the season',
  'scores.total': 'Total',
  'period.autumn': 'Autumn',
  'period.winter_break': 'Winter break',
  'period.end_of_season': 'End of season',
  'group.T': 'Technique',
  'group.I': 'Insight',
  'group.P': 'Personality',
  'group.S': 'Speed',
  'chart.radar': 'Spider diagram',
  'criterion.passing_receiving': 'Passing & receiving',
  'criterion.passing_receiving.short': 'Passing',
  'criterion.dribbling': 'Dribbling / 1-v-1',
  'criterion.dribbling.short': 'Dribbling',
  'criterion.shooting': 'Shooting',
  'criterion.shooting.short': 'Shooting',
  'criterion.positioning': 'Positioning',
  'criterion.positioning.short': 'Position',
  'criterion.awareness': 'Awareness (looking around)',
  'criterion.awareness.short': 'Awareness',
  'criterion.effort': 'Effort',
  'criterion.effort.short': 'Effort',
  'criterion.teamwork': 'Teamwork',
  'criterion.teamwork.short': 'Teamwork',
  'criterion.resilience': 'Dealing with setbacks',
  'criterion.resilience.short': 'Resilience',
  'criterion.start_speed': 'Starting speed',
  'criterion.start_speed.short': 'Start',
  'criterion.quick_decisions': 'Quick decisions & execution',
  'criterion.quick_decisions.short': 'Decisions',
  'admin.teams': 'Teams',
  'admin.newTeam': 'New team',
  'admin.teamPlaceholder': 'For example U10-2',
  'admin.season': 'Season',
  'admin.createTeam': 'Create team',
  'admin.players': 'Players',
  'admin.team': 'Team',
  'admin.remove': 'Remove',
  'admin.sure': 'Are you sure?',
  'admin.addPlayersLabel': 'Add players (first names, one per line)',
  'admin.add': 'Add',
  'admin.users': 'Users',
  'admin.inviteHint': 'Invite new users in the Supabase dashboard (Authentication, Users). They appear here once invited.',
  'admin.roleOf': 'Role of {name}',
  'admin.linkTeamLabel': 'Link a team',
  'admin.chooseTeam': 'Choose a team…',
  'admin.link': 'Link',
  'admin.unlink': 'Unlink',
}

const nl: Dict = {
  'app.title': 'TIPS Football assessment',
  'common.loading': 'Laden…',
  'common.signOut': 'Uitloggen',
  'common.language': 'Taal',
  'login.email': 'E-mailadres',
  'login.send': 'Stuur inloglink',
  'login.sent': 'Als dit e-mailadres is uitgenodigd, ontvang je zo een inloglink. Controleer ook je spam.',
  'login.error': 'Er ging iets mis. Probeer het later opnieuw.',
  'login.inviteOnly': 'Toegang alleen op uitnodiging van de club.',
  'role.admin': 'Admin',
  'role.coach': 'Coach',
  'role.tc': 'Technische commissie',
  'app.noProfile': 'Geen profiel gevonden. Neem contact op met de admin.',
  'nav.scores': 'Scores',
  'nav.admin': 'Beheer',
  'scores.team': 'Team',
  'scores.readOnly': 'Je hebt alleen leesrechten voor dit team.',
  'scores.noTeam': 'Je hebt nog geen team toegewezen gekregen. Vraag de admin om je aan een team te koppelen.',
  'scores.noPlayers': 'In dit team staan nog geen spelers.',
  'scores.tapName': 'Tik op een naam om die speler te openen.',
  'scores.strength': 'Sterk punt',
  'scores.focus': 'Aandachtspunt',
  'scores.teamAverage': 'Teamgemiddelde',
  'scores.teamSeason': 'Teamgemiddelde over het seizoen',
  'scores.total': 'Totaal',
  'period.autumn': 'Najaar',
  'period.winter_break': 'Winterstop',
  'period.end_of_season': 'Einde seizoen',
  'group.T': 'Techniek',
  'group.I': 'Inzicht',
  'group.P': 'Persoonlijkheid',
  'group.S': 'Snelheid',
  'chart.radar': 'Spinnenwebdiagram',
  'criterion.passing_receiving': 'Passen & aannemen',
  'criterion.passing_receiving.short': 'Passen',
  'criterion.dribbling': 'Dribbelen / 1-tegen-1',
  'criterion.dribbling.short': 'Dribbelen',
  'criterion.shooting': 'Schieten',
  'criterion.shooting.short': 'Schieten',
  'criterion.positioning': 'Positiekeuze',
  'criterion.positioning.short': 'Positie',
  'criterion.awareness': 'Overzicht (kijken)',
  'criterion.awareness.short': 'Overzicht',
  'criterion.effort': 'Inzet',
  'criterion.effort.short': 'Inzet',
  'criterion.teamwork': 'Samenwerken',
  'criterion.teamwork.short': 'Samenwerken',
  'criterion.resilience': 'Omgaan met tegenslag',
  'criterion.resilience.short': 'Tegenslag',
  'criterion.start_speed': 'Startsnelheid',
  'criterion.start_speed.short': 'Start',
  'criterion.quick_decisions': 'Snel beslissen & uitvoeren',
  'criterion.quick_decisions.short': 'Beslissen',
  'admin.teams': 'Teams',
  'admin.newTeam': 'Nieuw team',
  'admin.teamPlaceholder': 'Bijvoorbeeld JO10-2',
  'admin.season': 'Seizoen',
  'admin.createTeam': 'Team aanmaken',
  'admin.players': 'Spelers',
  'admin.team': 'Team',
  'admin.remove': 'Verwijder',
  'admin.sure': 'Zeker weten?',
  'admin.addPlayersLabel': 'Spelers toevoegen (voornamen, één per regel)',
  'admin.add': 'Toevoegen',
  'admin.users': 'Gebruikers',
  'admin.inviteHint': 'Nodig nieuwe gebruikers uit in het Supabase-dashboard (Authentication, Users). Ze verschijnen hier zodra ze zijn uitgenodigd.',
  'admin.roleOf': 'Rol van {name}',
  'admin.linkTeamLabel': 'Team koppelen',
  'admin.chooseTeam': 'Team kiezen…',
  'admin.link': 'Koppel',
  'admin.unlink': 'Ontkoppel',
}

const fr: Dict = {
  'app.title': 'Football fiche d’évaluation',
  'common.loading': 'Chargement…',
  'common.signOut': 'Se déconnecter',
  'common.language': 'Langue',
  'login.email': 'Adresse e-mail',
  'login.send': 'Envoyer le lien de connexion',
  'login.sent': 'Si cette adresse e-mail a été invitée, vous recevrez bientôt un lien de connexion. Vérifiez aussi vos courriers indésirables.',
  'login.error': 'Une erreur s’est produite. Veuillez réessayer plus tard.',
  'login.inviteOnly': 'Accès uniquement sur invitation du club.',
  'role.admin': 'Admin',
  'role.coach': 'Entraîneur',
  'role.tc': 'Commission technique',
  'app.noProfile': 'Aucun profil trouvé. Contactez l’administrateur.',
  'nav.scores': 'Scores',
  'nav.admin': 'Gestion',
  'scores.team': 'Équipe',
  'scores.readOnly': 'Vous avez uniquement un accès en lecture pour cette équipe.',
  'scores.noTeam': 'Aucune équipe ne vous a encore été attribuée. Demandez à l’administrateur de vous associer à une équipe.',
  'scores.noPlayers': 'Cette équipe n’a pas encore de joueurs.',
  'scores.tapName': 'Touchez un nom pour ouvrir ce joueur.',
  'scores.strength': 'Point fort',
  'scores.focus': 'Point d’attention',
  'scores.teamAverage': 'Moyenne de l’équipe',
  'scores.teamSeason': 'Moyenne de l’équipe sur la saison',
  'scores.total': 'Total',
  'period.autumn': 'Automne',
  'period.winter_break': 'Trêve hivernale',
  'period.end_of_season': 'Fin de saison',
  'group.T': 'Technique',
  'group.I': 'Vision de jeu',
  'group.P': 'Personnalité',
  'group.S': 'Vitesse',
  'chart.radar': 'Diagramme en toile d’araignée',
  'criterion.passing_receiving': 'Passes & contrôle',
  'criterion.passing_receiving.short': 'Passes',
  'criterion.dribbling': 'Dribble / 1 contre 1',
  'criterion.dribbling.short': 'Dribble',
  'criterion.shooting': 'Tir',
  'criterion.shooting.short': 'Tir',
  'criterion.positioning': 'Placement',
  'criterion.positioning.short': 'Placement',
  'criterion.awareness': 'Vision du jeu (regarder autour)',
  'criterion.awareness.short': 'Vision',
  'criterion.effort': 'Engagement',
  'criterion.effort.short': 'Engagement',
  'criterion.teamwork': 'Esprit d’équipe',
  'criterion.teamwork.short': 'Équipe',
  'criterion.resilience': 'Gestion des échecs',
  'criterion.resilience.short': 'Résilience',
  'criterion.start_speed': 'Vitesse de démarrage',
  'criterion.start_speed.short': 'Démarrage',
  'criterion.quick_decisions': 'Décisions rapides & exécution',
  'criterion.quick_decisions.short': 'Décisions',
  'admin.teams': 'Équipes',
  'admin.newTeam': 'Nouvelle équipe',
  'admin.teamPlaceholder': 'Par exemple U10-2',
  'admin.season': 'Saison',
  'admin.createTeam': 'Créer l’équipe',
  'admin.players': 'Joueurs',
  'admin.team': 'Équipe',
  'admin.remove': 'Supprimer',
  'admin.sure': 'Êtes-vous sûr ?',
  'admin.addPlayersLabel': 'Ajouter des joueurs (prénoms, un par ligne)',
  'admin.add': 'Ajouter',
  'admin.users': 'Utilisateurs',
  'admin.inviteHint': 'Invitez de nouveaux utilisateurs dans le tableau de bord Supabase (Authentication, Users). Ils apparaissent ici une fois invités.',
  'admin.roleOf': 'Rôle de {name}',
  'admin.linkTeamLabel': 'Associer une équipe',
  'admin.chooseTeam': 'Choisir une équipe…',
  'admin.link': 'Associer',
  'admin.unlink': 'Dissocier',
}

const de: Dict = {
  'app.title': 'Fussball Bewertungsbogen',
  'common.loading': 'Wird geladen…',
  'common.signOut': 'Abmelden',
  'common.language': 'Sprache',
  'login.email': 'E-Mail-Adresse',
  'login.send': 'Anmeldelink senden',
  'login.sent': 'Wenn diese E-Mail-Adresse eingeladen wurde, erhältst du in Kürze einen Anmeldelink. Prüfe auch deinen Spam-Ordner.',
  'login.error': 'Etwas ist schiefgelaufen. Bitte versuche es später erneut.',
  'login.inviteOnly': 'Zugang nur auf Einladung des Vereins.',
  'role.admin': 'Admin',
  'role.coach': 'Trainer',
  'role.tc': 'Technische Kommission',
  'app.noProfile': 'Kein Profil gefunden. Bitte wende dich an den Admin.',
  'nav.scores': 'Bewertungen',
  'nav.admin': 'Verwaltung',
  'scores.team': 'Mannschaft',
  'scores.readOnly': 'Du hast für diese Mannschaft nur Leserechte.',
  'scores.noTeam': 'Dir wurde noch keine Mannschaft zugewiesen. Bitte den Admin, dich mit einer Mannschaft zu verknüpfen.',
  'scores.noPlayers': 'In dieser Mannschaft gibt es noch keine Spieler.',
  'scores.tapName': 'Tippe auf einen Namen, um den Spieler zu öffnen.',
  'scores.strength': 'Stärke',
  'scores.focus': 'Entwicklungsfeld',
  'scores.teamAverage': 'Mannschaftsdurchschnitt',
  'scores.teamSeason': 'Mannschaftsdurchschnitt über die Saison',
  'scores.total': 'Gesamt',
  'period.autumn': 'Herbst',
  'period.winter_break': 'Winterpause',
  'period.end_of_season': 'Saisonende',
  'group.T': 'Technik',
  'group.I': 'Spielverständnis',
  'group.P': 'Persönlichkeit',
  'group.S': 'Tempo',
  'chart.radar': 'Netzdiagramm',
  'criterion.passing_receiving': 'Passen & Ballannahme',
  'criterion.passing_receiving.short': 'Passen',
  'criterion.dribbling': 'Dribbling / 1-gegen-1',
  'criterion.dribbling.short': 'Dribbling',
  'criterion.shooting': 'Torschuss',
  'criterion.shooting.short': 'Schuss',
  'criterion.positioning': 'Positionsspiel',
  'criterion.positioning.short': 'Position',
  'criterion.awareness': 'Übersicht (umschauen)',
  'criterion.awareness.short': 'Übersicht',
  'criterion.effort': 'Einsatz',
  'criterion.effort.short': 'Einsatz',
  'criterion.teamwork': 'Zusammenspiel',
  'criterion.teamwork.short': 'Teamplay',
  'criterion.resilience': 'Umgang mit Rückschlägen',
  'criterion.resilience.short': 'Rückschläge',
  'criterion.start_speed': 'Antrittsschnelligkeit',
  'criterion.start_speed.short': 'Antritt',
  'criterion.quick_decisions': 'Schnelle Entscheidungen & Ausführung',
  'criterion.quick_decisions.short': 'Entscheiden',
  'admin.teams': 'Mannschaften',
  'admin.newTeam': 'Neue Mannschaft',
  'admin.teamPlaceholder': 'Zum Beispiel U10-2',
  'admin.season': 'Saison',
  'admin.createTeam': 'Mannschaft anlegen',
  'admin.players': 'Spieler',
  'admin.team': 'Mannschaft',
  'admin.remove': 'Entfernen',
  'admin.sure': 'Sicher?',
  'admin.addPlayersLabel': 'Spieler hinzufügen (Vornamen, einer pro Zeile)',
  'admin.add': 'Hinzufügen',
  'admin.users': 'Benutzer',
  'admin.inviteHint': 'Lade neue Benutzer im Supabase-Dashboard ein (Authentication, Users). Sie erscheinen hier, sobald sie eingeladen wurden.',
  'admin.roleOf': 'Rolle von {name}',
  'admin.linkTeamLabel': 'Mannschaft verknüpfen',
  'admin.chooseTeam': 'Mannschaft wählen…',
  'admin.link': 'Verknüpfen',
  'admin.unlink': 'Trennen',
}

const DICTS: Record<Lang, Dict> = { en, nl, fr, de }
const STORAGE_KEY = 'scorecard-lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (LANGS.some(l => l.code === saved)) return saved as Lang
  } catch { /* storage unavailable */ }
  const browser = (navigator.language || 'en').slice(0, 2)
  return LANGS.some(l => l.code === browser) ? (browser as Lang) : 'en'
}

interface I18n {
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string, params?: Record<string, string>) => string
  fmt: (v: number | null) => string
}

const Ctx = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem(STORAGE_KEY, l) } catch { /* storage unavailable */ }
  }, [])

  const value = useMemo<I18n>(() => {
    const nf = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    return {
      lang,
      setLang,
      t: (key, params) => {
        let s = DICTS[lang][key] ?? en[key] ?? key
        for (const [k, v] of Object.entries(params ?? {})) s = s.split(`{${k}}`).join(v)
        return s
      },
      fmt: v => (v == null ? '–' : nf.format(v)),
    }
  }, [lang, setLang])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n(): I18n {
  const c = useContext(Ctx)
  if (!c) throw new Error('useI18n must be used inside I18nProvider')
  return c
}

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return (
    <select className="lang" aria-label={t('common.language')} value={lang} onChange={e => setLang(e.target.value as Lang)}>
      {LANGS.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
    </select>
  )
}

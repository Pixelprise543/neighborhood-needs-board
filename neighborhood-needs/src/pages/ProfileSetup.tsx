import { ProfileSetupForm } from '../components/profile/ProfileSetupForm'
import { Logo } from '../components/ui/Logo'
import { TopographyBackdrop } from '../components/ui/TopographyBackdrop'

export function ProfileSetupPage() {
  return (
    <div className="min-h-screen text-[var(--color-text)]">
      <TopographyBackdrop />
      <header className="page-wrap flex h-[72px] items-center"><Logo /></header>
      <main className="page-wrap pb-20 pt-8 lg:pt-14">
        <ProfileSetupForm />
      </main>
    </div>
  )
}

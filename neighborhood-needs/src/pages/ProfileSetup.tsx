import { ProfileSetupForm } from '../components/profile/ProfileSetupForm'
import { TopographyBackdrop } from '../components/ui/TopographyBackdrop'

export function ProfileSetupPage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-10 sm:py-16">
      <TopographyBackdrop />
      <ProfileSetupForm />
    </div>
  )
}

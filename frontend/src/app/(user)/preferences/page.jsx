"use client";

import {
  SettingsShell,
  SettingsSection,
} from "../../../components/settings-ui.jsx";
import ThemeToggle from "../../../components/theme-toggle.jsx";

export default function PreferencesPage() {
  return (
    <SettingsShell>
      <SettingsSection title="Tema">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-secondary/70">
            Terang, sistem, atau gelap
          </p>
          <ThemeToggle />
        </div>
      </SettingsSection>
    </SettingsShell>
  );
}

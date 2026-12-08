import type { ReactNode } from 'react';

import { LeadButton } from '@/components/leads/LeadProvider';
import { NavLinkItem, type NavSurface } from '@/components/nav/NavLinkItem';
import type { LeadSource } from '@/lib/leads/schema';

/**
 * The site's main button (owner, 2026-12-07): "Design your trip", a link to the planner.
 * The planner is English only, so Spanish and Japanese keep the enquiry form and their own label.
 */
export function DesignTripButton({ locale, source, menu, className, formOpen, after, children }: {
  locale: string;
  source: LeadSource;
  menu: NavSurface;
  className: string;
  /** Location for the form_open event, where the form is used. */
  formOpen?: string;
  after?: ReactNode;
  /** The form button's label (ES/JA). */
  children: ReactNode;
}) {
  if (locale === 'en') {
    const label = 'Design your trip';
    return (
      <NavLinkItem item={{ id: 'design_your_trip', label, href: '/design-your-trip' }} menu={menu} group="cta" position={0} className={className}>
        {label}{after}
      </NavLinkItem>
    );
  }
  return (
    <LeadButton source={source} className={className} {...(formOpen ? { openEvent: { name: 'form_open' as const, params: { location: formOpen } } } : {})}>
      {children}{after}
    </LeadButton>
  );
}

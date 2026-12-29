import { Moon, Sun } from 'lucide-react';
import { useRouter } from '../context/RouterContext';
import { useTheme } from '../context/ThemeContext';

const FOOTER_LOCALITIES = ['Benz Circle', 'MG Road', 'Labbipet', 'Patamata', 'Poranki', 'Kanuru'];

export function Footer() {
  const { navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();

  return (
    <footer className="border-t border-[#E4E0D9] bg-[#F7F5F1] dark:border-[#242933] dark:bg-[#0E1116]">
      <div className="mx-auto max-w-[1240px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-semibold text-[#0E1116] dark:text-[#F7F5F1]"
            >
              PeacEstate
            </button>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#6E6A60] dark:text-[#A39D91]">
              Curated residential listings and verified site visits across Vijayawada’s most liveable neighbourhoods.
            </p>
            <div className="mt-4 space-y-1 text-xs text-[#524E45] dark:text-[#B8B2A6]">
              <p>
                <a href="tel:+919014480783" className="tabular-nums transition-colors hover:text-[#C4622D]">
                  +91 90144 80783
                </a>
              </p>
              <p>
                <a href="mailto:ahmadraja984821@gmail.com" className="transition-colors hover:text-[#C4622D]">
                  ahmadraja984821@gmail.com
                </a>
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#E4E0D9] px-3.5 py-2 text-xs font-medium text-[#0E1116] transition-colors hover:border-[#C4622D] hover:text-[#C4622D] dark:border-[#2A303B] dark:text-[#F7F5F1]"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            </button>
          </div>

          <div>
            <h3 className="text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">Neighbourhoods</h3>
            <ul className="mt-4 space-y-2.5">
              {FOOTER_LOCALITIES.map((loc) => (
                <li key={loc}>
                  <button
                    type="button"
                    onClick={() => navigate(`/search?city=Vijayawada&locality=${encodeURIComponent(loc)}`)}
                    className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91] dark:hover:text-[#F7F5F1]"
                  >
                    {loc}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">Marketplace</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/search?listingType=SALE')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Homes for Sale
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/search?listingType=RENT')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Homes for Rent
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/agents')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Advisory Directory
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/properties/new')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  List a Property
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-[#0E1116] dark:text-[#F7F5F1]">Portals</h3>
            <ul className="mt-4 space-y-2.5">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/account')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Buyer Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Owner & Agent Console
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="text-sm text-[#6E6A60] transition-colors hover:text-[#C4622D] dark:text-[#A39D91]"
                >
                  Admin Operations
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#E4E0D9] pt-6 text-xs text-[#6E6A60] sm:flex-row sm:items-center dark:border-[#242933] dark:text-[#969083]">
          <p>© {new Date().getFullYear()} PeacEstate Real Estate Marketplace · Vijayawada, Andhra Pradesh</p>
          <p>Contact details remain masked until an enquiry or visit is requested.</p>
        </div>
      </div>
    </footer>
  );
}

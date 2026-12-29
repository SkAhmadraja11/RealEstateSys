import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { cn, formatINR, formatPropertyType } from '../lib/format';
import type { Property } from '../types/domain';

interface PropertyCardProps {
  property: Property;
  highlighted?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function PropertyCard({ property, highlighted, onMouseEnter, onMouseLeave }: PropertyCardProps) {
  const { navigate } = useRouter();
  const { user, favouriteIds, toggleFavourite, setReturnPath } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  const isSaved = favouriteIds.includes(property.id);
  const cover = property.images.find((i) => i.isCover) || property.images[0];

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      setReturnPath(window.location.pathname + window.location.search);
      navigate('/auth/login');
      return;
    }
    await toggleFavourite(property.id);
  };

  return (
    <article
      onClick={() => navigate(`/property/${property.slug}`)}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={cn(
        'group flex cursor-pointer flex-col overflow-hidden rounded-[24px] border bg-[#FFFEFC] transition-all duration-300 ease-out hover:-translate-y-1 dark:bg-[#151921]',
        highlighted
          ? 'border-[#C4622D]'
          : 'border-[#E4E0D9] hover:border-[#CFC8BC] dark:border-[#242933] dark:hover:border-[#3A4150]',
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECE7DE] dark:bg-[#1E232D]">
        {!imgFailed && cover ? (
          <img
            src={cover.url}
            alt={cover.alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#E4DDD1] to-[#CFC7B9] p-6 text-center dark:from-[#202630] dark:to-[#171C24]">
            <span className="font-display text-lg text-[#5A564D] dark:text-[#C5BFB3]">{property.locality}</span>
          </div>
        )}

        <button
          type="button"
          aria-label={isSaved ? 'Remove from saved homes' : 'Save home'}
          onClick={handleSave}
          className={cn(
            'absolute top-3.5 right-3.5 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4622D]',
            isSaved
              ? 'border-[#C4622D] bg-[#C4622D] text-[#F7F5F1]'
              : 'border-white/40 bg-[#0E1116]/45 text-white backdrop-blur-sm hover:bg-[#0E1116]/70',
          )}
        >
          <Heart className={cn('h-4 w-4', isSaved && 'fill-current')} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6E6A60] dark:text-[#A39D91]">
          <span>{property.locality}</span>
          <span aria-hidden="true">·</span>
          <span>{formatPropertyType(property.propertyType)}</span>
          {property.isVerifiedVisitActive && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#C4622D]">Verified visit</span>
            </>
          )}
          {property.reraApproved && !property.isVerifiedVisitActive && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#5A6C56] dark:text-[#9AB095]">RERA Verified</span>
            </>
          )}
        </div>

        <h3 className="mt-2 line-clamp-2 font-display text-[19px] font-medium leading-snug text-[#0E1116] transition-colors group-hover:text-[#C4622D] dark:text-[#F7F5F1] dark:group-hover:text-[#E18757]">
          {property.title}
        </h3>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 border-t border-[#E4E0D9] pt-3.5 dark:border-[#242933]">
            <span className="tabular-nums text-[17px] font-semibold text-[#0E1116] dark:text-[#F7F5F1]">
              {formatINR(property.price, property.listingType)}
            </span>
            <span className="tabular-nums text-xs text-[#6E6A60] dark:text-[#A39D91]">
              {property.bhk > 0 ? `${property.bhk} BHK · ` : ''}
              {property.superAreaSqft.toLocaleString('en-IN')} sq.ft.
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}

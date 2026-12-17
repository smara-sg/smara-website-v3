import { Gift, ShoppingBasket, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/context';
import { useCart } from '../shop/context';

export default function CollectFilterButton({ slug, className }: { slug: string; className: string }) {
  const { user } = useAuth();
  const cart = useCart();
  if (slug === 'moonlit-mandala') return <Link to={user ? '/my-filters/' : '/account/'} className={className}><Gift size={72} strokeWidth={1.5} aria-hidden="true" /><span>Free with your account</span></Link>;
  if (cart.owned.includes(slug)) return <Link to={`/my-filters/camera/?filter=${slug}`} className={className}><Check size={72} strokeWidth={1.5} aria-hidden="true" /><span>In your collection</span></Link>;
  if (cart.items.includes(slug)) return <Link to="/cart/" className={className}><Check size={72} strokeWidth={1.5} aria-hidden="true" /><span>Added · View cart</span></Link>;
  return <button type="button" disabled={!cart.ready} onClick={() => cart.add(slug)} className={className}><ShoppingBasket size={72} strokeWidth={1.5} aria-hidden="true" /><span>Buy this Art Filter</span></button>;
}

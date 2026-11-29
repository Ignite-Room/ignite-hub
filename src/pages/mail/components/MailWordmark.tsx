import igniteLogo from '@/assets/ignite-logo.png';
import { cn } from '@/lib/utils';

/**
 * The Ignite Mail lockup: the company mark, the name, and the word "Mail" set
 * lighter beside it — the same shape Gmail and Outlook use, where the product word
 * is secondary to the brand rather than competing with it.
 */
export default function MailWordmark({ size = 'md', className }: {
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}) {
    const metrics = {
        sm: { img: 'h-6', text: 'text-lg' },
        md: { img: 'h-7', text: 'text-xl' },
        lg: { img: 'h-9', text: 'text-2xl' },
    }[size];

    return (
        <span className={cn('flex select-none items-center gap-2.5', className)}>
            <img src={igniteLogo} alt="" className={cn(metrics.img, 'w-auto')} />
            <span className={cn('font-heading leading-none tracking-tight', metrics.text)}>
                <span className="font-bold text-foreground">Ignite</span>
                <span className="ml-1.5 font-normal text-muted-foreground">Mail</span>
            </span>
        </span>
    );
}

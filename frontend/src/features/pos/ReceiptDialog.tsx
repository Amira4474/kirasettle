import { Printer, ShoppingCart } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Receipt } from '../sales/Receipt'
import type { Sale } from '../sales/types'

interface ReceiptDialogProps {
  sale: Sale
  onNewSale: () => void
}

/** Shown after a successful checkout: the receipt, with Print and New sale. */
export function ReceiptDialog({ sale, onNewSale }: ReceiptDialogProps) {
  return (
    <Dialog
      open
      onClose={onNewSale}
      title="Sale complete"
      footer={
        <>
          <Button variant="secondary" icon={Printer} onClick={() => window.print()}>
            Print
          </Button>
          <Button icon={ShoppingCart} onClick={onNewSale} autoFocus>
            New sale
          </Button>
        </>
      }
    >
      <Receipt sale={sale} />
    </Dialog>
  )
}

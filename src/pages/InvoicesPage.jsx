import { useState } from 'react'
import Header from '../components/common/Header'
import { CirclePlus, FileText } from 'lucide-react'
import GenerateInvoice from '../components/Invoices/GenerateInvoice'
import InvoiceList from '../components/Invoices/InvoiceList'
const InvoicesPage = () => {
     const [message, setMessage] = useState("invoiceList");
    //     const [viewStack, setViewStack] = useState(["ListBeds"]);
    //     const currentView = viewStack[viewStack.length-1];
    //     const goTo = (view) => setViewStack((prev) => [...prev, view]);
    //     const goBack = () => {
    //       console.log("back is Clicked ")
    //     if (viewStack.length > 1) {
    //       setViewStack((prev) => prev.slice(0, -1));
    //     }
    //     console.log("Hallo"+viewStack[0])
    //   };
    
        const updateMessage = (newMessage) => {
            setMessage(newMessage);
        }
  return (
    // <div className='flex-1 overflow-auto relative z-10'></div>
    <div className='flex-1 overflow-auto relative z-10'>
        <Header title={"Invoices Page"}></Header>
        <main className='max-w-7xl mx-auto py-6 px-4 lg:px-8'>
        <div className='mb-6 flex flex-wrap gap-2' role='group' aria-label='Invoice views'>
          {[
            { view: 'generateInvoice', label: 'Generate New Invoice', icon: CirclePlus },
            { view: 'invoiceList', label: 'Invoice List', icon: FileText },
          ].map(({ view, label, icon: Icon }) => {
            const active = message === view
            return (
              <button
                key={view}
                type='button'
                aria-pressed={active}
                onClick={() => updateMessage(view)}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                  active
                    ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                    : 'border-gray-700 bg-gray-800/70 text-gray-300 hover:border-gray-600 hover:bg-gray-700 hover:text-white'
                }`}
              >
                <Icon size={16} aria-hidden='true' />
                {label}
              </button>
            )
          })}
        </div>
        {
        message ==='generateInvoice'
        ? <GenerateInvoice></GenerateInvoice>
        : <InvoiceList updateMessage={updateMessage}></InvoiceList>
        }
        </main>
    </div>
  )
};

export default InvoicesPage;
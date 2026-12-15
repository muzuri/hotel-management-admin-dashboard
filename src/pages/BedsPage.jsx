import React, {useState} from 'react'
import Header from '../components/common/Header'
import BedsTable from '../components/Beds/BedsTable'
import BedRegister from '../components/Beds/BedRegister'
import BookedBeds from '../components/Beds/BookedBeds'
import UserRoom from '../components/rooms/UserRoom'
import CRUDTable from '../components/rooms/CRUDTable'
import AvailableBeds from '../components/Beds/AvailableBeds'
import AssignRoomBeds from '../components/rooms/AssignRoomBeds'
import BedsDeactivate from '../components/Beds/BedsDeactivate'
import AllLockedBeds from '../components/Beds/AllLockedBeds'
import BackButton from '../components/common/BackButton'
import { BedDouble, BedSingle, CalendarCheck, CirclePlus, Lock, UserRoundX } from "lucide-react";

const BedsPage = () => {
    const [message, setMessage] = useState("bedList");
    const [viewStack, setViewStack] = useState(["ListBeds"]);
    const currentView = viewStack[viewStack.length-1];
    const goTo = (view) => setViewStack((prev) => [...prev, view]);
    const goBack = () => {
      console.log("back is Clicked ")
    if (viewStack.length > 1) {
      setViewStack((prev) => prev.slice(0, -1));
    }
    console.log("Hallo"+viewStack[0])
  };

    const updateMessage = (newMessage) => {
        setMessage(newMessage);
    }

    const navigationButtons = [
      { view: "assignBed", label: "Add new Bed", icon: CirclePlus, active: message === "assignBed" || message === "newBed" },
      { view: "bookedBed", label: "Booked Beds", icon: CalendarCheck, active: message === "bookedBed" },
      { view: "availableBed", label: "Available Beds", icon: BedSingle, active: message === "availableBed" },
      { view: "deactivateBed", label: "Deactivated Beds", icon: UserRoundX, active: message === "deactivateBed" },
      { view: "beds", label: "All Beds", icon: BedDouble, active: message === "beds" || message === "bedList" },
      { view: "lockedBeds", label: "Locked Beds", icon: Lock, active: message === "lockedBeds" },
    ];

    
  return (
    // <div className='flex-1 overflow-auto relative z-10'></div>
    <div className='flex-1 overflow-auto relative z-10'>
        <Header title={"Beds in Hotel"}></Header>
        <main className='max-w-7xl mx-auto py-6 px-4 lg:px-8'>
        <div className='mb-6 flex flex-wrap gap-2' role='group' aria-label='Bed views'>
          {navigationButtons.map(({ view, label, icon: Icon, active }) => (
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
          ))}
        </div>
        {
        message ==='assignBed'
        ? <AssignRoomBeds updateMessage={updateMessage}></AssignRoomBeds>

        : message ==='newBed'
        ? <BedRegister updateMessage={updateMessage}></BedRegister>

        :message ==='bookedBed'
        ? <BookedBeds/>

        :message === "availableBed"
        ? <AvailableBeds updateMessage={updateMessage}></AvailableBeds>
        :message==="deactivateBed"
        ?<BedsDeactivate></BedsDeactivate>
        :message==="lockedBeds"
        ?<AllLockedBeds></AllLockedBeds>
        :message ==="beds"
        ?<BedsTable></BedsTable>
        : <BedsTable updateMessage={updateMessage}></BedsTable>
        }
        </main>
    </div>
  )
}

export default BedsPage
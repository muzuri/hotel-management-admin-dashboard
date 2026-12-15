import { motion } from "framer-motion";
import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext';
import { isTokenExpired } from '../../context/AuthUtil'
import { Edit, Search, Trash2, View, TextIcon, FileDownIcon } from "lucide-react";
import * as XLSX from "xlsx";
import StatCard from "../common/StatCard";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Package, TrendingUp, AlertTriangle, DollarSign, EuroIcon } from 'lucide-react'
import { getPaymentStatusLabel, getStatusBadgeClass, getCurrencySymbol, getPaymentIcon } from "../Utils/helpers";

const BookingsTable = () => {
  const formatDate = (date) => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  };
  const currentDate = new Date();
  const startingDate = new Date();

  startingDate.setDate(currentDate.getDate() - 5);
  const [isLoading, setIsLoading] = useState(true);

  const [data, setData] = useState([]); // Store API data
  const [search, setSearch] = useState(""); // Search input state
  const [reference, setReference] = useState("");
  const [filteredData, setFilteredData] = useState([]); // Store filtered data
  const [startDate, setStartDate] = useState(formatDate(startingDate));
  const [endDate, setEndDate] = useState(formatDate(currentDate));
  const [totalAmount, setTotalAmount] = useState(0);
  const [netAmount, setNetAmount] = useState(0);
  const [totalBooking, setTotalBooking] = useState(0);
  const { logout } = useContext(AuthContext);

  useEffect(() => {
    // Fetch data from API
    const token = sessionStorage.getItem('token');
    if (!token) return;
    if (isTokenExpired(token)) {
      console.error('Token is expired...')
      logout()
    }
    const url = `${import.meta.env.VITE_API_BASE_URL}/hotel/booking`
    const fetchData = async () => {
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${JSON.parse(token)}`,
            "Content-Type": "application/json",  // if you're sending JSON
          }
        });
        const result = await response.json();
        setData(result);
        setFilteredData(result); // Initialize filteredData with full data
        // console.log('filtered data ....')
        // console.log(filteredData);
        totalRevenue(result);
        netRevenue(result);
        setTotalBooking(result.length);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, []);
  useEffect(() => {
    // Filter data based on search input
    const filtered = data.filter((item) =>
      item.reference.toLowerCase().includes(reference.toLowerCase())
    );
    setFilteredData(filtered);
    totalRevenue(filtered)
    netRevenue(filtered)
    setTotalBooking(filtered.length)
  }, [reference, data]);
  useEffect(() => {
    const filtered = data.filter((item) => {
      const itemDate = new Date(item.booking_date);
      const from = startDate ? new Date(startDate) : null;
      const to = endDate ? new Date(endDate) : null;

      return (!from || itemDate >= from) && (!to || itemDate <= to);
    });


    //   {"id":214,"created_by":null,"updated_by":null,"created_at":"2025-07-11T17:26:56.25972",
    // "updated_at":null,"deleted_by":null,"booking_name":"Jean de Dieu BIRORI","booking_date":"2025-07-11",
    // "status":null,
    // 	"customer_id":"12","reference":"00000214","booked_by":"0","booked_beds"
    setFilteredData(filtered);
    //console.log('filtered by date ....'+ JSON.stringify(filtered));
    totalRevenue(filtered)
    netRevenue(filtered)
    setTotalBooking(filtered.length)
  }, [startDate, endDate, data])

  const downloadBooking = (data) => {
    const flattened = data.flatMap((booking) =>
      booking.booked_beds.map((bed) => ({
        BookingName: booking.booking_name,
        Reference: booking.reference,
        booking_date: booking.booking_date,
        "Checkin-Date": bed.checking_in_date,
        "Checking-out-date": bed.checking_out_date,
        "Payment Amount": booking.payment.amount,
        "Payment Status": booking.payment.payment_status,
        "Payment Currency": booking.payment.currency
      }))
    );

    const worksheet = XLSX.utils.json_to_sheet(flattened);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");
    XLSX.writeFile(workbook, "table_data.xlsx");
  }


  // ...existing code...
  const generateInvoice = async (booking) => {
    if (!booking) return;

    // helper - fetch image and convert to data URL
    const loadImageAsDataUrl = async (url) => {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Logo fetch failed");
      const blob = await res.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    };

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // try to load JPEG logo (defaults to /logo.jpg)
    const logoPath = (import.meta && import.meta.env && import.meta.env.VITE_LOGO_PATH) || "/xenon_logo.jpg";
    let logoDataUrl = null;
    let logoFmt = "JPEG";
    try {
      logoDataUrl = await loadImageAsDataUrl(logoPath);
      // detect format from dataURL
      const mime = (logoDataUrl.split(",")[0].match(/data:(image\/[a-zA-Z+]+);base64/) || [])[1] || "image/jpeg";
      logoFmt = mime === "image/png" ? "PNG" : "JPEG";
      // place logo centered at the very top
      const logoW = 40; // max width
      const logoH = 20; // fixed height (keeps proportion reasonable)
      const logoX = (pageWidth - logoW) / 12;
      const logoY = 8;
      doc.addImage(logoDataUrl, logoFmt, logoX, logoY, logoW, logoH);
    } catch (e) {
      // ignore if logo not available
      logoDataUrl = null;
    }

    // helpers for content
    const safeRef = (booking.reference || booking.booking_name || Date.now()).toString().replace(/[^a-z0-9-_]/gi, "_");
    const formatCurrency = (amt, cur) => {
      const n = Number(amt || 0);
      return `${cur ? cur + " " : ""}${n.toFixed(2)}`;
    };
    const formatDisplayDate = (d) => {
      try {
        const date = new Date(d);
        return isNaN(date.getTime()) ? "" : date.toLocaleDateString();
      } catch {
        return "";
      }
    };

    // header text (below the top logo if present)
    const headerStartY = logoDataUrl ? 40 : 20;
    const headerX = 14;
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Xenon Hostel UG", headerX, headerStartY);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Robert-Bosch-Straße 32", headerX, headerStartY + 6);
    doc.text("63303 Dreieich", headerX, headerStartY + 11);
    doc.text("+49 172 4164023", headerX, headerStartY + 16);

    // invoice meta (right)
    doc.setFontSize(12);
    doc.text(`Rechnungsnummer/ Invoice Number: ${booking.reference || safeRef}`, pageWidth - 14, headerStartY, { align: "right" });
    doc.text(`Rechnungsdatum/ Invoice Date: ${formatDisplayDate(new Date())}`, pageWidth - 14, headerStartY + 6, { align: "right" });

    // customer / booking block
    let startY = headerStartY + 32;
    doc.setFontSize(11);
    // fetch customer details (if available) and show them in the invoice
    let customer = null;
    if (booking.customer_id) {
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/hotel/customer/${booking.customer_id}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${JSON.parse(token)}` } : {})
            }
          }
        );
        if (res.ok) customer = await res.json();
        console.log("Customer data for invoice:", customer.data);
      } catch (e) {
        // fail silently — we'll fall back to booking fields
        customer = null;
      }
    }

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Kunde/Client:", 14, startY);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal")
    // prefer customer.name/email/phone from API, else fall back to booking fields
    const billName = customer.data?.names;
    const billEmail = customer.data?.email;
    const billPhone = customer.data?.phone;

    doc.text(billName, 14, startY + 6);
    let yOffset = startY + 12;
    if (billEmail) {
      doc.text(billEmail, 14, yOffset);
      yOffset += 6;
    }
    if (billPhone) {
      doc.text(billPhone, 14, yOffset);
      yOffset += 6;
    }
    if (customer.data.address_id) {
      // fetch address details
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/hotel/address/${customer.data.address_id}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${JSON.parse(token)}` } : {})
            }
          }
        );
        if (res.ok) customer = await res.json();
        console.log("Customer data for invoice:", customer.data);
      } catch (e) {
        // fail silently — we'll fall back to booking fields
        customer = null;
      }
      // wrap address if long
      doc.text("Address:", 14, yOffset);
      doc.text(customer.data.street, 14, yOffset + 6);
      doc.text(customer.data.post_code + " " + customer.data.city, 14, yOffset + 12);
    }
    // booking/payment info block (right)
    const infoRightX = pageWidth - 14;
    const statusLabel = getPaymentStatusLabel(booking.payment?.payment_status);
    doc.text(`Netto(Net Amount): ${formatCurrency(booking.payment?.amount, booking.payment?.currency)}`, infoRightX, startY + 18, { align: "right" });
    doc.text(`MwSt./VAT(7%): ${formatCurrency(booking.payment?.tax, booking.payment?.currency)}`, infoRightX, startY + 24, { align: "right" });
    doc.text(`Brutto(Total Amount Due): ${formatCurrency(booking.payment?.amount + booking.payment?.tax, booking.payment?.currency)}`, infoRightX, startY + 30, { align: "right" });
    doc.text(`Payment Status: ${statusLabel}`, infoRightX, startY + 6, { align: "right" });
    doc.text(`Payment Method: ${booking.payment?.payment_method || "N/A"}`, infoRightX, startY + 12, { align: "right" });
    // table of booked beds using autoTable
    const tableStartY = startY + 42;
    const beds = (booking.booked_beds || []).map((bed, idx) => ([
      String(idx + 1),
      bed.bed_id || "-",
      bed.room_category || "-",
      formatDisplayDate(bed.checking_in_date),
      formatDisplayDate(bed.checking_out_date)
    ]));
    console.log("Beds data for invoice table:", beds);
    // Room details for the invoice table
    console.log("Room details for invoice table:", booking.booked_beds.map(bed => bed.room_num));

    autoTable(doc, {
      head: [["#", "Bed ID", "Room Category", "Check-in", "Check-out"]],
      body: beds.length ? beds : [["-", "-", "-", "-", "-"]],
      startY: tableStartY,
      theme: "grid",
      styles: { fontSize: 10 },
      headStyles: { fillColor: [40, 116, 240] }
    });

    // totals and notes after table
    const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 8 : tableStartY + 40;
    doc.setFontSize(11);
    doc.text("Notes:", 14, finalY);
    doc.setFontSize(10);
    // wrap long notes
    const notes = booking.notes || "Total amount (Brutto) includes 7% VAT.";
    const splitNotes = doc.splitTextToSize(notes, pageWidth - 28);
    doc.text(splitNotes, 14, finalY + 6);
    doc.text("Hinweis: Der Gesamtbetrag (Brutto) enthält 7% Mehrwertsteuer.", 14, finalY + 12)



    // totals on right
    doc.setFontSize(11);
    doc.text("Total Paid:", pageWidth - 60, finalY + 6, { align: "right" });
    doc.text(formatCurrency(booking.payment?.amount + booking.payment?.tax || 0, booking.payment?.currency), pageWidth - 14, finalY + 6, { align: "right" });

    // footer: page numbers + small logo bottom-left (JPEG supported)
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      if (logoDataUrl) {
        doc.addImage(logoDataUrl, logoFmt, 14, pageHeight - 20, 30, 10);
      }
      const footerText = `Page ${i} of ${pageCount}`;
      doc.setFontSize(9);
      doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: "center" });
      doc.setFontSize(9);
      doc.text("Xenon Hostel UG • booking@xenonhostel.com", pageWidth - 14, pageHeight - 10, { align: "right" });
    }

    doc.save(`Invoice_${safeRef}.pdf`);
  }
  // ...existing code...



  const totalRevenue = (bookings) => {
    // Sum booking.payment.amount for each booking (defensive parsing)
    const total = (bookings || []).reduce((sum, item) => {
      const amt = item && item.payment && item.payment.amount && (item.payment.payment_status === 'PYD' || item.payment.payment_status === 'SUC') ? Number(item.payment.amount) + Number(item.payment.tax) : 0;
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0);
    setTotalAmount(total.toFixed(2));
  }

  const netRevenue = (bookings) => {
    // Sum booking.payment.amount for each booking (defensive parsing)
    const total = (bookings || []).reduce((sum, item) => {
      const amt = item && item.payment && item.payment.net_mount && (item.payment.payment_status === 'PYD' || item.payment.payment_status === 'SUC') ? Number(item.payment.net_mount) : 0;
      return sum + (Number.isFinite(amt) ? amt : 0);
    }, 0);
    setNetAmount(total.toFixed(2));
  }

  return (
    <motion.div
      className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700 mb-8'
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <motion.div
        className='mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3'
        initial={{ opacity: 0, y: 200 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <StatCard name='Total Booking' icon={Package} value={totalBooking} color='#6366F1' />
        {/* <StatCard name='Top Selling Room' icon={TrendingUp} value={89} color='#10B981' />
					<StatCard name='Low Stock' icon={AlertTriangle} value={23} color='#F59E0B' /> */}
        <StatCard name='Total Revenue' icon={EuroIcon} value={`${netAmount}`} color='#EF4444' />
        <StatCard name='Brute Revenue' icon={EuroIcon} value={`${totalAmount}`} color='#EF4444' />
      </motion.div>
      <div className='mb-6 flex flex-wrap items-end gap-4'>
        <h2 className='mr-auto self-center text-lg font-semibold text-gray-100'>Bookings</h2>
        <div className='relative w-full sm:w-64'>
          <input
            type='text'
            placeholder='Search by Reference number...'
            className='w-full rounded-lg border border-gray-600 bg-gray-900/50 py-2.5 pl-10 pr-4 text-sm text-gray-100 placeholder-gray-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30'
            value={reference}
            onChange={(e) => setReference(e.target.value)}

          />
          <Search className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' size={18} />
        </div>
        <div>
          <button onClick={() => downloadBooking(filteredData)}
            className="inline-flex items-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-sm font-medium text-indigo-300 transition-colors hover:bg-indigo-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-800">Generate Report</button>
        </div>
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="block text-xs font-medium text-gray-400">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 block rounded-lg border border-gray-600 bg-gray-900/50 px-3 py-2 text-sm text-gray-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 block rounded-lg border border-gray-600 bg-gray-900/50 px-3 py-2 text-sm text-gray-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            />
          </div>
        </div>
      </div>


      <div className='overflow-x-auto rounded-xl border border-gray-700/80 bg-gray-900/30'>
        <table className='min-w-full text-left text-sm'>
          <thead className='border-b border-gray-700/80 bg-gray-900/60'>
            <tr>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                #
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Reference ID
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Booking Name
              </th>
              {/* <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
								Customer ID
							</th> */}
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Total Amount
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Net Amount
              </th>
              <th className="whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400">
                Tax
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Payment Method
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Booking Date
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Payment Status
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Invoice
              </th>
              <th className='whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-gray-400'>
                Actions
              </th>
            </tr>
          </thead>

          <tbody className='divide-y divide-gray-700/70'>

            {filteredData.length > 0 ? (
              filteredData.map((booking, bookingId) =>
              // booking.booked_beds.map((bed, bedId)=>
              (
                <motion.tr
                  key={bookingId}
                  className='transition-colors hover:bg-gray-700/30'
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}>

                  <td className='whitespace-nowrap px-6 py-4 font-medium text-gray-400'>{bookingId + 1}</td>
                  <td className='whitespace-nowrap px-6 py-4 font-semibold text-indigo-300'>{booking.reference}</td>
                  <td className='whitespace-nowrap px-6 py-4 font-medium text-gray-100'>{booking.booking_name}</td>
                  {/* <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.customer_id}</td> */}
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.payment ? getCurrencySymbol(booking.payment.currency) + ' ' + (Number(booking.payment.amount) + Number(booking.payment.tax)).toFixed(2) : '-'}</td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.payment ? getCurrencySymbol(booking.payment.currency) + ' ' + booking.payment.net_mount : '-'}</td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.payment ? getCurrencySymbol(booking.payment.currency) + ' ' + booking.payment.tax : '-'}</td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.payment ? getPaymentIcon(booking.payment.payment_method) : '-'}</td>
                  {/* <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.payment ? booking.payment.currency:'-'}</td> */}
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{booking.booking_date}</td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(booking.payment?.payment_status)}`}>
                      {getPaymentStatusLabel(booking.payment?.payment_status)}
                    </span>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
                    <button className='inline-flex items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2 text-indigo-300 transition-colors hover:bg-indigo-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400' onClick={() => generateInvoice(booking)}>
                      <FileDownIcon size={18} />
                    </button>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
                    <button className='inline-flex items-center justify-center rounded-lg border border-gray-600 bg-gray-700/50 p-2 text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400'>
                      <View size={18} />
                    </button>
                  </td>
                </motion.tr>
              ))
            ) : (
              <tr>
                <td colSpan="3" className="px-6 py-12 text-center text-sm text-gray-400">No data found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );
};
export default BookingsTable;
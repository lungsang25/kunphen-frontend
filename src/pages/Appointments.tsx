import { useState } from "react";
import { motion } from "framer-motion";
import { Phone, Mail, MapPin, Clock, Send } from "lucide-react";
import { toast } from "sonner";
import SEO from "@/components/SEO";
import { PAGE_META } from "@/lib/site";

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 },
};

const LOCATIONS = [
  {
    name: "Main Office",
    address: "Kunphen Marg, Kathmandu 44600, Nepal",
    phone: "+977 1-5351920",
    phoneHref: "tel:+97715351920",
    hours: "Mon – Sat: 9:00 AM – 5:00 PM (Sunday Closed)",
    mapQuery: "Kunphen Tibetan Medical Centre, Chhetrapati, Kathmandu, Nepal",
  },
  {
    name: "Branch Office",
    address: "Inside the Boudha Circle, Kathmandu, Nepal",
    phone: "+977 1-4586198",
    phoneHref: "tel:+97714586198",
    hours: "Sun – Fri: 9:00 AM – 5:00 PM (Saturday Closed)",
    mapQuery: "Boudhanath Stupa, Kathmandu, Nepal",
  },
];

const Appointments = () => {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: "",
    reason: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Appointment request submitted! We will contact you shortly.");
    setForm({ name: "", phone: "", email: "", date: "", time: "", reason: "" });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <>
      <SEO {...PAGE_META["/appointments"]} />
    <main className="pt-20">
      <section className="section-padding">
        <div className="container mx-auto max-w-6xl">
          <motion.div {...fadeUp} className="text-center mb-12">
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">
              Location & Appointments
            </h1>
            <div className="tibetan-divider mb-6" />
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Form */}
            <motion.div {...fadeUp}>
              <h2 className="font-display text-2xl font-semibold text-foreground mb-6">
                Book an Appointment
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={form.name}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    placeholder="Your full name"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={form.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="+977 1-5351920"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      placeholder="email@example.com"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Preferred Date</label>
                    <input
                      type="date"
                      name="date"
                      required
                      value={form.date}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1">Preferred Time</label>
                    <select
                      name="time"
                      required
                      value={form.time}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="">Select time</option>
                      <option value="9:00">9:00 AM</option>
                      <option value="10:00">10:00 AM</option>
                      <option value="11:00">11:00 AM</option>
                      <option value="14:00">2:00 PM</option>
                      <option value="15:00">3:00 PM</option>
                      <option value="16:00">4:00 PM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">Reason for Visit</label>
                  <textarea
                    name="reason"
                    rows={3}
                    value={form.reason}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 bg-card border border-border rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                    placeholder="Briefly describe your health concern..."
                  />
                </div>
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 rounded-md text-sm font-medium hover:bg-maroon-dark transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Submit Appointment Request
                </button>
              </form>
            </motion.div>

            {/* Contact + Map */}
            <motion.div {...fadeUp} transition={{ duration: 0.6, delay: 0.2 }}>
              <h2 className="font-display text-2xl font-semibold text-foreground mb-6">
                Contact & Location
              </h2>

              <div className="space-y-6">
                {LOCATIONS.map((loc) => (
                  <div key={loc.name} className="rounded-lg border border-border bg-card overflow-hidden">
                    <div className="aspect-video">
                      <iframe
                        src={`https://www.google.com/maps?q=${encodeURIComponent(loc.mapQuery)}&output=embed`}
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        title={`Kunphen ${loc.name} location`}
                      />
                    </div>
                    <div className="p-5 space-y-3">
                      <h3 className="font-display text-lg font-semibold text-foreground">{loc.name}</h3>
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-foreground">{loc.address}</span>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <a href={loc.phoneHref} className="text-sm text-foreground hover:text-primary transition-colors">
                          {loc.phone}
                        </a>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-foreground">{loc.hours}</span>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <a href="mailto:info@kunphen.com" className="text-sm text-foreground hover:text-primary transition-colors">
                    info@kunphen.com
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </main>
    </>
  );
};

export default Appointments;

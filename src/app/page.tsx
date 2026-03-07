'use client';

import React, { useState } from 'react';

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    projectType: '',
    budget: '',
    description: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitMessage('');

    try {
      // Simular envío del formulario
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Aquí normalmente enviarías los datos a tu backend
      console.log('Formulario enviado:', formData);

      setSubmitMessage('¡Formulario enviado exitosamente! Nos pondremos en contacto contigo pronto.');
      setFormData({
        name: '',
        email: '',
        phone: '',
        company: '',
        projectType: '',
        budget: '',
        description: ''
      });

      // Cerrar modal después de 3 segundos
      setTimeout(() => {
        setIsModalOpen(false);
        setSubmitMessage('');
      }, 3000);

    } catch (error) {
      setSubmitMessage('Hubo un error al enviar el formulario. Por favor, intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Modal de Cotización */}
      {typeof window !== 'undefined' && isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
            <div className="relative inline-block transform overflow-hidden rounded-lg bg-surface-dark text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:align-middle border border-border-dark">
              <div className="bg-surface-dark px-4 pb-4 pt-5 sm:p-6 sm:pb-4">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white" id="modal-title">
                    Cotizar Proyecto
                  </h3>
                  <button
                    type="button"
                    className="text-slate-400 hover:text-white transition-colors"
                    onClick={() => setIsModalOpen(false)}
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                {submitMessage && (
                  <div className={`mb-4 p-3 rounded-lg ${submitMessage.includes('exitosamente')
                    ? 'bg-green-900/20 border border-green-500/30 text-green-400'
                    : 'bg-red-900/20 border border-red-500/30 text-red-400'
                    }`}>
                    {submitMessage}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-1">
                        Nombre completo *
                      </label>
                      <input
                        type="text"
                        name="name"
                        id="name"
                        required
                        value={formData.name}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="Tu nombre completo"
                      />
                    </div>
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1">
                        Correo electrónico *
                      </label>
                      <input
                        type="email"
                        name="email"
                        id="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="tu@email.com"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-slate-300 mb-1">
                        Teléfono *
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        id="phone"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="+58 412-1234567"
                      />
                    </div>
                    <div>
                      <label htmlFor="company" className="block text-sm font-medium text-slate-300 mb-1">
                        Empresa (opcional)
                      </label>
                      <input
                        type="text"
                        name="company"
                        id="company"
                        value={formData.company}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                        placeholder="Nombre de tu empresa"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="projectType" className="block text-sm font-medium text-slate-300 mb-1">
                        Tipo de proyecto *
                      </label>
                      <select
                        name="projectType"
                        id="projectType"
                        required
                        value={formData.projectType}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      >
                        <option value="">Selecciona una opción</option>
                        <option value="web">Página Web</option>
                        <option value="app">Aplicación Móvil</option>
                        <option value="ecommerce">Tienda Online</option>
                        <option value="saas">SaaS</option>
                        <option value="ia">Integración IA</option>
                        <option value="otro">Otro</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="budget" className="block text-sm font-medium text-slate-300 mb-1">
                        Presupuesto estimado
                      </label>
                      <select
                        name="budget"
                        id="budget"
                        value={formData.budget}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                      >
                        <option value="">Selecciona una opción</option>
                        <option value="500-1000">$500 - $1,000</option>
                        <option value="1000-3000">$1,000 - $3,000</option>
                        <option value="3000-5000">$3,000 - $5,000</option>
                        <option value="5000+">$5,000+</option>
                        <option value="sin-precio">Sin presupuesto definido</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-1">
                      Descripción del proyecto *
                    </label>
                    <textarea
                      name="description"
                      id="description"
                      required
                      rows={4}
                      value={formData.description}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 bg-background-dark border border-border-dark rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none"
                      placeholder="Cuéntanos sobre tu proyecto, requisitos, plazos y cualquier detalle importante..."
                    ></textarea>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-2 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background-dark transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>
                          Enviando...
                        </span>
                      ) : (
                        'Enviar Cotización'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navbar */}
      <header className="w-full border-b border-border-dark  backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex size-28 items-center justify-center rounded  text-primary">
                <img src="/logo.jpeg" alt="Logo" className="h-32 w-34  rounded-full object-contain" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">Grupo Jooz</span>
            </div>
            <nav className="hidden md:flex items-center gap-8">
              <a className="text-sm font-medium text-slate-300 hover:text-primary transition-colors" href="#">
                Inicio
              </a>
              <a className="text-sm font-medium text-slate-300 hover:text-primary transition-colors" href="#about">
                Nosotros
              </a>
              <a className="text-sm font-medium text-slate-300 hover:text-primary transition-colors" href="#services">
                Servicios
              </a>
              <a className="text-sm font-medium text-slate-300 hover:text-primary transition-colors" href="#portfolio">
                Portafolio
              </a>
            </nav>
            <div className="flex items-center gap-4">
              <button
                className="hidden sm:flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition-transform hover:scale-105 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background-dark"
                onClick={() => setIsModalOpen(true)}
              >
                Cotizar Proyecto
              </button>
              <button className="md:hidden text-white">
                <span className="material-symbols-outlined">menu</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative flex min-h-[600px] flex-col items-center justify-center overflow-hidden px-4 py-20 text-center">
        {/* Background decorative elements */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-background-dark to-background-dark pointer-events-none" />
        <div
          className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(#362249 1px, transparent 1px), linear-gradient(90deg, #362249 1px, transparent 1px)",
            backgroundSize: '40px 40px',
          }}
        />
        <div className="relative z-10 max-w-4xl space-y-6">
          <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-secondary backdrop-blur-sm">
            <span className="animate-pulse mr-2 inline-block h-2 w-2 rounded-full bg-secondary" />
            Innovación desde Venezuela para el Mundo
          </div>
          <h1 className="text-5xl font-bold tracking-tight text-white sm:text-6xl md:text-7xl">
            Desarrollo Web y Móvil <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary via-white to-primary">
              del Futuro
            </span>

          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-400">
            Transformamos su visión digital con Soluciones de Software de Alto
            Impacto. Código limpio, arquitecturas escalables y diseño centrado
            en el usuario.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <button
              className="h-12 w-full sm:w-auto min-w-[160px] rounded-lg bg-primary px-6 font-bold text-white shadow-[0_0_20px_rgba(140,37,244,0.3)] transition-all hover:bg-primary/90 hover:shadow-[0_0_30px_rgba(140,37,244,0.5)]"
              onClick={() => setIsModalOpen(true)}
            >
              Comenzar Ahora
            </button>
            <button className="h-12 w-full sm:w-auto min-w-[160px] rounded-lg border border-slate-600 bg-transparent px-6 font-bold text-white hover:bg-white/5 transition-colors">
              Ver Portafolio
            </button>
          </div>
        </div>
      </section>

      {/* About / Stats Section */}
      <section className="py-20 relative bg-background-dark border-t border-border-dark" id="about">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl mb-4">
              Nuestra Evolución
            </h2>
            <p className="text-slate-400 max-w-2xl text-lg">
              Más de 10 años creando soluciones tecnológicas de vanguardia,
              adaptándonos a los cambios del ecosistema digital. Comprometidos con
              la excelencia en cada proyecto.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="group relative overflow-hidden rounded-xl bg-surface-dark border border-border-dark p-8 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(140,37,244,0.15)]">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <span className="material-symbols-outlined text-3xl">verified</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-white">
                Experiencia Comprobada
              </h3>
              <p className="text-slate-400">
                Más de 10 años de experiencia en el mercado venezolano e internacional,
                entregando resultados tangibles y soluciones de alto impacto.
              </p>
            </div>
            {/* Card 2 */}
            <div className="group relative overflow-hidden rounded-xl bg-surface-dark border border-border-dark p-8 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(140,37,244,0.15)]">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <span className="material-symbols-outlined text-3xl">code</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-white">
                Vanguardia Tecnológica
              </h3>
              <p className="text-slate-400">
                Especialistas en Full Stack JS. Dominamos el ecosistema moderno:
                Node.js, Next.js, React y tecnologías de punta para soluciones escalables.
              </p>
            </div>
            {/* Card 3 */}
            <div className="group relative overflow-hidden rounded-xl bg-surface-dark border border-border-dark p-8 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-[0_0_20px_rgba(140,37,244,0.15)]">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                <span className="material-symbols-outlined text-3xl">cloud</span>
              </div>
              <h3 className="mb-2 text-xl font-bold text-white">Arquitectura de Nube</h3>
              <p className="text-slate-400">
                Despliegue escalable, seguro y de alta disponibilidad con
                infraestructuras en AWS, Vercel y servicios cloud modernos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-surface-dark/30" id="services">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <span className="text-primary font-bold tracking-wider uppercase text-sm">Servicios Especializados</span>
              <h2 className="text-3xl font-bold text-white sm:text-4xl mt-2">Soluciones Integrales</h2>
              <p className="text-slate-400 mt-2 max-w-2xl">
                Transformamos su visión digital con soluciones tecnológicas de vanguardia.
                Especialistas en desarrollo web, móvil y arquitectura cloud.
              </p>
            </div>
            <button className="text-white flex items-center gap-2 hover:text-primary transition-colors font-medium">
              Ver todos los servicios <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Service 1 */}
            <div className="group rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-6 hover:bg-white/10 transition-all cursor-pointer">
              <div className="h-48 w-full rounded-xl bg-gradient-to-br from-indigo-900 to-purple-900 mb-6 flex items-center justify-center overflow-hidden relative">
                {/* Placeholder abstract image for service */}
                <div className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-overlay" data-alt="Abstract purple code pattern" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDjtSt0Vqmf_-F4ZrJjoCzsrIZTwP306k-wF_XSW9bHlVoEszSj_o0MjOWZgxES1KdFvqPV7zVkHxYgVeAxGJdmKkJnrpCQDCUWRqa0ysKnRdaX-VGJRntMI3ehzBOaS3kiZttPbMPa3hqHPiB-W-TKWDh50vBjYzAW7XN5vZUHRamH7_jknqJHVIqhqnyRJy52yt18rXhmaSGRKSybuayxDMLryJlywuznKTmM86-Mhe_PditkmsNy5Mt_pOPTOdTog0XGt8dJ9LI')" }}></div>
                <span className="material-symbols-outlined text-5xl text-white relative z-10">smartphone</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-secondary transition-colors">Desarrollo Móvil</h3>
              <p className="text-sm text-slate-400">Apps nativas y multiplataforma optimizadas para iOS y Android.</p>
            </div>
            {/* Service 2 */}
            <div className="group rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-6 hover:bg-white/10 transition-all cursor-pointer">
              <div className="h-48 w-full rounded-xl bg-gradient-to-br from-blue-900 to-cyan-900 mb-6 flex items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-overlay" data-alt="Abstract blue digital network" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCvZbrTruzXW6Y-ti4Gtrwqo-Lyhf-zEDpaKfON7DbOb3zyNmWW8jd_9oTkj4TfGtnpx5-YkEC6sQQD13mHrBIENCYBsvg2awuEPwj4RCigAXcCOcoX98y_0-FQ_afyL7nIIgUvQQ-Bd70b0wH739OU7G6_c8XKNRLy5bm8qk_dTs3D42DtuFcMeVDB-XWY4citIs0YQdavZunO2c8xvWIU6Nqd3W3tQUZcPSqfoMMQ_I-IAqbpvUPjLBN1jE9hwyf1HI6E-5FuViA')" }}></div>
                <span className="material-symbols-outlined text-5xl text-white relative z-10">devices</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-secondary transition-colors">Web Reactiva</h3>
              <p className="text-sm text-slate-400">Interfaces UI/UX modernas, rápidas y adaptables a cualquier dispositivo.</p>
            </div>
            {/* Service 3 */}
            <div className="group rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-6 hover:bg-white/10 transition-all cursor-pointer">
              <div className="h-48 w-full rounded-xl bg-gradient-to-br from-purple-900 to-pink-900 mb-6 flex items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-overlay" data-alt="Abstract ai neural network nodes" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD8ChrnP1mCyCVtfXUAslQ8-wOlgN3CGNCSPTyjrMT58CLH0CcJtyhpH6JpwYqSDIq9NobAnHUuXU0Xw9vSL4X4EIJjJN36NJ70MSv7M5Q2tZZsumxOc8QToueLzbclB1EKGUXCbFXmZrntbF2k9STiZK998uyt551VFG0bpGq1JjVDzEqhv_3dm4reh-g0H09MP4bbEsh-jvOkFWdt2Qvq2aNoq6gruHXGXD9X0aXH0e4PO-hDNkTgljLqjmBLCvD_fUbhG8Oc1Uo')" }}></div>
                <span className="material-symbols-outlined text-5xl text-white relative z-10">psychology</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-secondary transition-colors">Integración IA</h3>
              <p className="text-sm text-slate-400">Potenciamos su software con algoritmos inteligentes y automatización.</p>
            </div>
            {/* Service 4 */}
            <div className="group rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-6 hover:bg-white/10 transition-all cursor-pointer">
              <div className="h-48 w-full rounded-xl bg-gradient-to-br from-emerald-900 to-teal-900 mb-6 flex items-center justify-center overflow-hidden relative">
                <div className="absolute inset-0 bg-cover bg-center opacity-60 mix-blend-overlay" data-alt="Abstract green data flow chart" style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuA0tmwSzIyWIIXC9_t0h-HJ5wOZEVPBZ_rRNCqN5HA3XCzqyqZPGUnePdFSByzC5s4wriVGCTAI6f5_6ROXmCx4_3baSSRrJeWbushS0-ulHWa_cFNcnVvtEzSx-gdUMC1fG3l-g_CJ7aDjPKvMbqCbxO3WyKf6nvEKmL-QPvd4gr7N-Llf0k0Nlweco4Sq9_k_0oOjLFC88jsMOtQGJhYinCIm4nUmHkMug8hUIz5ATbmiqGys0SCvTx3QO6RlgZqPTIol4YSwQE0')" }}></div>
                <span className="material-symbols-outlined text-5xl text-white relative z-10">shopping_cart</span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-secondary transition-colors">E-commerce</h3>
              <p className="text-sm text-slate-400">Plataformas de venta robustas, seguras y diseñadas para convertir.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-background-dark border-y border-border-dark relative overflow-hidden">
        <div className="absolute -right-64 -top-64 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl pointer-events-none"></div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Liderazgo Técnico</h2>
            <p className="mt-4 text-slate-400">Expertos detrás de cada línea de código.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {/* Profile Card 1 */}
            <div className="flex flex-col md:flex-row overflow-hidden rounded-2xl bg-surface-dark border border-border-dark shadow-2xl cursor-pointer" onClick={() => setIsProfileModalOpen(true)}>
              <div className="w-full md:w-2/5 relative h-80 md:h-auto">
                <img
                  className="absolute inset-0 h-full w-full object-cover"
                  data-alt="Professional portrait of Jesús Oropeza"
                  src="/jesus_ororpeza.png"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-dark to-transparent md:bg-gradient-to-r"></div>
                <div className="absolute bottom-4 left-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
                    <span className="material-symbols-outlined text-xs">visibility</span>
                    Ver CV
                  </span>
                </div>
              </div>
              <div className="w-full md:w-3/5 p-8 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center rounded-md bg-secondary/10 px-2 py-1 text-xs font-medium text-secondary ring-1 ring-inset ring-secondary/20">System Analyst</span>
                  <span className="inline-flex items-center rounded-md bg-purple-400/10 px-2 py-1 text-xs font-medium text-purple-400 ring-1 ring-inset ring-purple-400/20">IT Infrastructure</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-1">Jesús Oropeza</h3>
                <p className="text-primary font-medium mb-6">Desarrollador</p>
                <p className="text-slate-300 mb-6 leading-relaxed">
                  Analista de Sistemas con más de 10 años de experiencia en administración de infraestructura IT y desarrollo backend. Especialista en arquitectura de sistemas escalables, administración de servidores Linux y optimización de procesos mediante tecnología de punta.
                </p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">database</span> Backend
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">terminal</span> Linux
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">deployed_code</span> Scalable Arch
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">cloud</span> Cloud Services
                  </div>
                </div>
              </div>
            </div>

            {/* Profile Card 2 */}
            <div className="flex flex-col md:flex-row overflow-hidden rounded-2xl bg-surface-dark border border-border-dark shadow-2xl">
              <div className="w-full md:w-2/5 relative h-80 md:h-auto">
                <img
                  className="absolute inset-0 h-full w-full object-cover"
                  data-alt="Professional portrait of a male developer"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDNHInfaowZLgGoFvDN68QrxXOgu8E7gfYLQzwt3k2pTUqzLXVLQIUNglJkmIU9bay8qMGrd872sSnaJK4tG0jLJ5hDpBTO6eeGgWPj1lP9QonAN1SipbbvfAC-4Qjco0-NnoB_u7UBPJwBCxksYSJIhlGVCqPJJIgU6mASGFeD9O1Ru2hf9GGD7Wkdp7YIGQibMHS9Lz5KB9l2WokBvTW-5kgPjtTSA2G_0jC2Dh530qGNso2C7C5bhsb2y_6i7nEfPB4lauRV1fs"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-dark to-transparent md:bg-gradient-to-r"></div>
              </div>
              <div className="w-full md:w-3/5 p-8 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-flex items-center rounded-md bg-secondary/10 px-2 py-1 text-xs font-medium text-secondary ring-1 ring-inset ring-secondary/20">Full Stack Developer</span>
                  <span className="inline-flex items-center rounded-md bg-purple-400/10 px-2 py-1 text-xs font-medium text-purple-400 ring-1 ring-inset ring-purple-400/20">DevOps</span>
                </div>
                <h3 className="text-3xl font-bold text-white mb-1">Ysabel Zarraga</h3>
                <p className="text-primary font-medium mb-6">Desarrollador</p>
                <p className="text-slate-300 mb-6 leading-relaxed">
                  Experto en desarrollo full stack y automatización de procesos DevOps. Apasionado por crear soluciones eficientes y escalables. Especialista en integración de tecnologías modernas y optimización de flujos de trabajo.
                </p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">code</span> Frontend
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">cloud</span> Cloud
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">settings</span> DevOps
                  </div>
                  <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-4 py-2 text-sm text-slate-300">
                    <span className="material-symbols-outlined text-base text-primary">integration_instructions</span> API Integration
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Section */}
      <section className="py-20 bg-background-dark" id="portfolio">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div>
              <h2 className="text-3xl font-bold text-white sm:text-4xl">Portafolio Reciente</h2>
              <p className="mt-4 text-slate-400 text-lg">Productos digitales innovadores y SaaS de alto rendimiento. Soluciones tecnológicas que impulsan el crecimiento de nuestros clientes.</p>
            </div>
            <button className="text-white flex items-center gap-2 hover:text-primary transition-colors font-medium">
              Ver todos el portafolio <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Project 1 */}
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-dark border border-border-dark">
              <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-70 group-hover:opacity-40" data-alt="Dashboard interface on a laptop screen with data charts" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAYlHhNXq_fDKgc0bduXfKLO0vv94OVo9ZnFq2s8G47otnRKqmTMzF8snU_1F6MxYtcAx9SzmtuezinJEj6uwhTYx24VZZgGvpx9oPzCwyJuitMhNNP3rjemiOAcM4NI3H9IkIO_Q0R5mvWhplYQHubczciZ4bXdhnOKUjInjW_8DB77k5b63XJaNA4oI7E2LtXIQ3VSWgxJTWVz-XUvWZ9YmOnY9FhO9jX-1MQVLDFsi7NLh0Uk0249dFOTqilYjoJ5vkg5YUrPQ" />
              <div className="absolute inset-0 bg-gradient-to-t from-background-dark via-transparent to-transparent opacity-90"></div>
              <div className="absolute bottom-0 left-0 w-full p-6 translate-y-2 transition-transform duration-300 group-hover:translate-y-0">
                <p className="text-secondary text-sm font-bold mb-1">Fintech</p>
                <h3 className="text-2xl font-bold text-white mb-2">Plataforma de Pagos</h3>
                <p className="text-slate-300 text-sm line-clamp-2 mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Sistema de gestión financiera con integración bancaria en tiempo real.</p>
                <a className="inline-flex items-center text-white hover:text-primary font-medium text-sm" href="#">Ver Caso <span className="material-symbols-outlined text-sm ml-1">arrow_outward</span></a>
              </div>
            </div>
            {/* Project 2 */}
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-dark border border-border-dark">
              <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-70 group-hover:opacity-40" data-alt="Data visualization dashboard with dark theme" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCQ5dpaOPC5iLiUz6y5XBiDFA4yL8oZqeKFE4z_tCNPTzH4JLI2juFRFM7752Zbc96YJk5DYaaXzAEDIiotaTeDHKOTrONCLPcWpGtWEhwVsjuaAwMd_aB9TnOqOl8pWHDVGy_IdkY7Ku5f314FhLJKH_UbDMfShg16oSsGFdlKWozUj2Wj_IvLdqg8olAb7224L_hgqzGNMMxgAAUhPKNGZMrsJTZ8wA7IKwBtyvhKWKUM6yLQ2RlEG5nX2BjjdEQy2LVnVj0qRL4" />
              <div className="absolute inset-0 bg-gradient-to-t from-background-dark via-transparent to-transparent opacity-90"></div>
              <div className="absolute bottom-0 left-0 w-full p-6 translate-y-2 transition-transform duration-300 group-hover:translate-y-0">
                <p className="text-secondary text-sm font-bold mb-1">SaaS</p>
                <h3 className="text-2xl font-bold text-white mb-2">Analytics Dashboard</h3>
                <p className="text-slate-300 text-sm line-clamp-2 mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Panel de control administrativo para métricas empresariales avanzadas.</p>
                <a className="inline-flex items-center text-white hover:text-primary font-medium text-sm" href="#">Ver Caso <span className="material-symbols-outlined text-sm ml-1">arrow_outward</span></a>
              </div>
            </div>
            {/* Project 3 */}
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-dark border border-border-dark">
              <img className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 opacity-70 group-hover:opacity-40" data-alt="Smartphone displaying a modern mobile app interface" src="https://lh3.googleusercontent.com/aida-public/AB6AXuA65zoym77zv7Udxuq8QBy3YNLQ1_mBDWY81X6UdEaw_ij1zG68mjiyPKEdNlsU0FhdJ5P3Mx0m_4aL8n9P0mGwPPIvniZiDKRjvVoq5DwIDYI0elz3KCICs5zvLwkZK88HBpWt8KzrbwiAGMa6vjW7RJdKCjKZhNbzQbVBhvb3hpSAxHb6WIK1Sk3snTGosr7X14sg713I5z_c77-5KMpBXhdfr9h0O7FQUaiKyLcxf5NGxcnyfWq2ng_W5dc0n5IBOeotA1bF2N4" />
              <div className="absolute inset-0 bg-gradient-to-t from-background-dark via-transparent to-transparent opacity-90"></div>
              <div className="absolute bottom-0 left-0 w-full p-6 translate-y-2 transition-transform duration-300 group-hover:translate-y-0">
                <p className="text-secondary text-sm font-bold mb-1">Mobile App</p>
                <h3 className="text-2xl font-bold text-white mb-2">Delivery Express</h3>
                <p className="text-slate-300 text-sm line-clamp-2 mb-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Aplicación móvil nativa para logística de última milla y rastreo GPS.</p>
                <a className="inline-flex items-center text-white hover:text-primary font-medium text-sm" href="#">Ver Caso <span className="material-symbols-outlined text-sm ml-1">arrow_outward</span></a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Modal */}
      {typeof window !== 'undefined' && isProfileModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="profile-modal-title" role="dialog" aria-modal="true">
          <div className="flex min-h-screen items-center justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-900 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsProfileModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:h-screen sm:align-middle" aria-hidden="true">&#8203;</span>
            <div className="relative inline-block transform overflow-hidden rounded-2xl bg-surface-dark text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-4xl sm:align-middle border border-border-dark">
              <div className="bg-surface-dark px-6 pb-6 pt-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="flex size-16 items-center justify-center rounded-full bg-primary/20 text-primary">
                      <img src="/jesus_ororpeza.png" alt="Jesús Oropeza" className="h-14 w-14 rounded-full object-cover" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-white" id="profile-modal-title">Jesús Oropeza</h3>
                      <p className="text-primary font-medium">Analista de Sistemas & Desarrollador Backend</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="text-slate-400 hover:text-white transition-colors"
                    onClick={() => setIsProfileModalOpen(false)}
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Left Column - Professional Info */}
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-semibold text-white mb-3">Sobre Mí</h4>
                      <p className="text-slate-300 leading-relaxed">
                        Analista de Sistemas con más de 10 años de experiencia en administración de infraestructura IT y desarrollo backend.
                        Especialista en arquitectura de sistemas escalables, administración de servidores Linux y optimización de procesos mediante tecnología de punta.
                      </p>
                    </div>

                    <div>
                      <h4 className="text-lg font-semibold text-white mb-3">Especialidades Técnicas</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-3 py-2 text-sm text-slate-300">
                          <span className="material-symbols-outlined text-base text-primary">database</span> Backend
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-3 py-2 text-sm text-slate-300">
                          <span className="material-symbols-outlined text-base text-primary">terminal</span> Linux
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-3 py-2 text-sm text-slate-300">
                          <span className="material-symbols-outlined text-base text-primary">deployed_code</span> Scalable Arch
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-border-dark bg-background-dark px-3 py-2 text-sm text-slate-300">
                          <span className="material-symbols-outlined text-base text-primary">cloud</span> Cloud Services
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-lg font-semibold text-white mb-3">Experiencia</h4>
                      <div className="space-y-3">
                        <div className="border-l-2 border-primary pl-4">
                          <h5 className="font-medium text-white">Analista de Sistemas</h5>
                          <p className="text-slate-400 text-sm">10+ años de experiencia</p>
                        </div>
                        <div className="border-l-2 border-secondary pl-4">
                          <h5 className="font-medium text-white">Infraestructura IT</h5>
                          <p className="text-slate-400 text-sm">Administración y optimización</p>
                        </div>
                        <div className="border-l-2 border-purple-400 pl-4">
                          <h5 className="font-medium text-white">Desarrollo Backend</h5>
                          <p className="text-slate-400 text-sm">Soluciones escalables</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column - Technology Carousel */}
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-lg font-semibold text-white mb-4">Tecnologías</h4>
                      <div className="grid grid-cols-3 gap-4">
                        {/* Backend Technologies */}
                        <div className="group bg-background-dark rounded-lg p-4 border border-border-dark hover:border-primary/50 transition-all">
                          <div className="flex justify-center mb-3">
                            <span className="text-3xl">⚙️</span>
                          </div>
                          <h5 className="font-medium text-white text-center mb-2">Backend</h5>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Node.js
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Express
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Databases
                            </div>
                          </div>
                        </div>

                        {/* Cloud & DevOps */}
                        <div className="group bg-background-dark rounded-lg p-4 border border-border-dark hover:border-primary/50 transition-all">
                          <div className="flex justify-center mb-3">
                            <span className="text-3xl">☁️</span>
                          </div>
                          <h5 className="font-medium text-white text-center mb-2">Cloud</h5>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> AWS
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Vercel
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Docker
                            </div>
                          </div>
                        </div>

                        {/* Linux & Infrastructure */}
                        <div className="group bg-background-dark rounded-lg p-4 border border-border-dark hover:border-primary/50 transition-all">
                          <div className="flex justify-center mb-3">
                            <span className="text-3xl">🐧</span>
                          </div>
                          <h5 className="font-medium text-white text-center mb-2">Linux</h5>
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Server Admin
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> Shell Scripting
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <span className="text-primary">•</span> System Optimization
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-lg font-semibold text-white mb-4">Proyectos Destacados</h4>
                      <div className="space-y-3">
                        <div className="bg-background-dark rounded-lg p-4 border border-border-dark">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-white">Sistema de Gestión Financiera</h5>
                            <span className="text-xs text-slate-400">Fintech</span>
                          </div>
                          <p className="text-slate-400 text-sm">Plataforma con integración bancaria en tiempo real para gestión financiera empresarial.</p>
                        </div>
                        <div className="bg-background-dark rounded-lg p-4 border border-border-dark">
                          <div className="flex items-center justify-between mb-2">
                            <h5 className="font-medium text-white">Analytics Dashboard</h5>
                            <span className="text-xs text-slate-400">SaaS</span>
                          </div>
                          <p className="text-slate-400 text-sm">Panel de control administrativo para métricas empresariales avanzadas.</p>
                        </div>
                      </div>
                    </div>

                    {/* <div className="flex gap-4 pt-4">
                      <button className="flex-1 bg-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-primary/90 transition-colors">
                        Contactar
                      </button>
                      <button className="flex-1 border border-border-dark text-white font-bold py-3 px-4 rounded-lg hover:bg-white/5 transition-colors">
                        Descargar CV
                      </button> 
                    </div>*/}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-[#130b1a] border-t border-border-dark text-slate-400">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex size-6 items-center justify-center rounded bg-primary/20 text-primary">
                  <span className="material-symbols-outlined text-sm">terminal</span>
                </div>
                <span className="text-lg font-bold text-white">Grupo Jooz</span>
              </div>
              <p className="text-sm max-w-md mb-6">
                Desarrollamos el futuro digital de su empresa. Innovación, calidad y compromiso en cada línea de código.
              </p>
              <div className="flex gap-4">
                <a className="text-slate-400 hover:text-primary transition-colors" href="#">
                  <span className="sr-only">Instagram</span>
                  <svg aria-hidden="true" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                    <path clipRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 4.043-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-4.043-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772 4.902 4.902 0 011.772-1.153c.636-.247 1.363-.416 2.427-.465C9.673 2.013 10.03 2 12.488 2h-.173zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" fillRule="evenodd"></path>
                  </svg>
                </a>
                {/* Add other social icons if needed */}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">Servicios</h3>
              <ul className="space-y-3">
                <li><a className="hover:text-primary transition-colors text-sm" href="#">Desarrollo Web</a></li>
                <li><a className="hover:text-primary transition-colors text-sm" href="#">Aplicaciones Móviles</a></li>
                <li><a className="hover:text-primary transition-colors text-sm" href="#">Consultoría Cloud</a></li>
                <li><a className="hover:text-primary transition-colors text-sm" href="#">Diseño UI/UX</a></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase mb-4">Contacto</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-lg">location_on</span>
                  <span>Punto Fijo, Falcón,<br />Venezuela</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-lg">call</span>
                  <span>+58 414-6274986<br />+58 412-7924589</span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-lg">alternate_email</span>
                  <span>@grupojooz</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border-dark pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs">© 2026 Grupo Jooz. Todos los derechos reservados.</p>
            <div className="flex gap-6">
              <a className="text-xs hover:text-white transition-colors" href="#">Privacidad</a>
              <a className="text-xs hover:text-white transition-colors" href="#">Términos</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}


import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api.js';
import { Job } from '../types.js';
import {
  Sparkles,
  MapPin,
  Clock,
  Briefcase,
  CheckCircle2,
  Send,
  X,
  AlertCircle,
  TrendingUp,
  Heart,
  Zap,
  Coffee,
  Mail,
  UploadCloud,
  FileText,
  ExternalLink,
  Paperclip,
  Check
} from 'lucide-react';

export const CareersPage: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  // Application Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [applyJob, setApplyJob] = useState<Job | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    linkedin: '',
    portfolio: '',
    resume_note: ''
  });
  const [resumeFile, setResumeFile] = useState<{
    name: string;
    size: string;
    dataUrl: string;
    file: File;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applyStatus, setApplyStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [autoEmailTriggered, setAutoEmailTriggered] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    async function loadJobs() {
      try {
        const data = await api.getCareers();
        setJobs(data);
        if (data.length > 0) setSelectedJob(data[0]);
      } catch (err) {
        console.error('Failed to load careers', err);
      } finally {
        setLoading(false);
      }
    }
    loadJobs();
  }, []);

  const handleOpenApply = (job: Job) => {
    setApplyJob(job);
    setApplyStatus(null);
    setResumeFile(null);
    setAutoEmailTriggered(false);
    setModalOpen(true);
  };

  const handleFileProcess = (file: File) => {
    const sizeInKb = Math.round(file.size / 1024);
    const sizeStr = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setResumeFile({
        name: file.name,
        size: sizeStr,
        dataUrl,
        file
      });
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const triggerEmailToCompany = (jobTitle: string, candidateName: string, candidateEmail: string, candidatePhone: string, fileName?: string) => {
    const subject = encodeURIComponent(`Resume & Job Application: ${jobTitle} - ${candidateName || 'Applicant'}`);
    const bodyLines = [
      `To: Startup Tech Solutions Careers Team <Startuptechsolution.in@gmail.com>`,
      ``,
      `Hello Hiring Team,`,
      ``,
      `I am submitting my resume and candidate profile for the role of "${jobTitle}".`,
      ``,
      `=== CANDIDATE PROFILE ===`,
      `Full Name: ${candidateName || 'Applicant'}`,
      `Email: ${candidateEmail || 'Not specified'}`,
      `Phone: ${candidatePhone || 'Not specified'}`,
      formData.linkedin ? `LinkedIn: ${formData.linkedin}` : null,
      formData.portfolio ? `Portfolio / GitHub: ${formData.portfolio}` : null,
      fileName ? `Attached Resume File: ${fileName}` : null,
      ``,
      formData.resume_note ? `Candidate Note:\n${formData.resume_note}\n` : null,
      `========================`,
      ``,
      `Thank you for reviewing my application!`,
      `${candidateName || 'Applicant'}`
    ].filter(Boolean).join('\n');

    const mailto = `mailto:Startuptechsolution.in@gmail.com?subject=${subject}&body=${encodeURIComponent(bodyLines)}`;
    window.location.href = mailto;
    setAutoEmailTriggered(true);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyJob) return;
    setSubmitting(true);
    setApplyStatus(null);

    try {
      const res = await api.applyForJob(applyJob.slug, {
        ...formData,
        resume_file_name: resumeFile?.name,
        resume_file_data: resumeFile?.dataUrl,
        resume_file_size: resumeFile?.size
      });

      // Automatically trigger sending resume to company email
      triggerEmailToCompany(
        applyJob.title,
        formData.name,
        formData.email,
        formData.phone,
        resumeFile?.name
      );

      setApplyStatus({
        success: true,
        message: res.message || 'Application and resume sent successfully to Startuptechsolution.in@gmail.com!'
      });

      setFormData({
        name: '',
        email: '',
        phone: '',
        linkedin: '',
        portfolio: '',
        resume_note: ''
      });
      setResumeFile(null);
    } catch (err: any) {
      setApplyStatus({ success: false, message: err.message || 'Application failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const perks = [
    {
      icon: TrendingUp,
      title: 'High-Impact Work',
      desc: 'Build systems used by real enterprises handling thousands of transactions daily.'
    },
    {
      icon: Zap,
      title: 'Fast Growth & Mentorship',
      desc: 'Work directly alongside our founders with rapid technical skill advancement.'
    },
    {
      icon: Coffee,
      title: 'Flexible Hybrid & Remote',
      desc: 'Modern work structure combining Proddatur office hub and remote autonomy.'
    },
    {
      icon: Heart,
      title: 'Competitive Compensation',
      desc: 'Above-market pay bands, performance incentives, and milestone bonuses.'
    }
  ];

  return (
    <div className="pt-28 pb-20">
      {/* Header */}
      <section className="py-16 sm:py-20 border-b border-white/5 relative overflow-hidden text-center">
        <div className="ambient-glow w-[500px] h-[500px] -top-24 left-1/2 -translate-x-1/2 bg-amber-500/10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-amber-300 mb-6">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Join Startup Tech Solutions</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-extrabold text-white tracking-tight mb-6">
            Build the Future of Enterprise <br />
            <span className="text-gold-gradient">Software & Artificial Intelligence</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
            We are looking for ambitious engineers, product researchers, and growth specialists
            who love crafting high-speed, reliable digital systems. Send your resume directly to our hiring team.
          </p>
        </div>
      </section>

      {/* Culture & Perks */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-b border-white/5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {perks.map((p, i) => {
            const Icon = p.icon;
            return (
              <div key={i} className="glass-panel p-6 rounded-2xl border border-white/10">
                <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white mb-2">{p.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Job Openings Section */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <div className="text-xs uppercase tracking-widest font-semibold text-amber-400 mb-2">
            Current Openings
          </div>
          <h2 className="text-3xl font-heading font-bold text-white tracking-tight">
            Explore Open Roles ({jobs.length})
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Directly apply online or send your resume to our company email at{' '}
            <a
              href="mailto:Startuptechsolution.in@gmail.com"
              className="text-amber-400 hover:text-white underline font-semibold transition-colors"
            >
              Startuptechsolution.in@gmail.com
            </a>
          </p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="glass-panel h-36 rounded-2xl animate-pulse bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Jobs List (Left) */}
            <div className="lg:col-span-5 space-y-4">
              {jobs.map((job) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    className={`p-6 rounded-2xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? 'bg-amber-400/10 border-amber-400/50 shadow-xl'
                        : 'glass-panel border-white/10 hover:border-white/20'
                    }`}
                  >
                    {/* Note above the role: Send your resume to company email */}
                    <div className="mb-3 px-3 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border border-amber-400/30 flex flex-wrap items-center justify-between gap-1 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                        <Mail className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Send your resume to company email</span>
                      </div>
                      <a
                        href={`mailto:Startuptechsolution.in@gmail.com?subject=Application for ${encodeURIComponent(job.title)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] font-mono text-amber-400 hover:text-white font-medium underline flex items-center gap-1"
                        title="Send resume via email"
                      >
                        <span>Startuptechsolution.in@gmail.com</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex items-center justify-between text-xs text-amber-400 font-semibold mb-2">
                      <span>{job.department}</span>
                      <span className="text-slate-400">{job.job_type}</span>
                    </div>

                    <h3 className="text-lg font-heading font-bold text-white mb-2">
                      {job.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-3">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>{job.location}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                        <span>{job.experience_level}</span>
                      </div>
                    </div>

                    {job.salary_range && (
                      <div className="text-xs font-medium text-slate-300 flex items-center justify-between">
                        <span>{job.salary_range}</span>
                        <span className="text-amber-400 font-semibold text-[11px] hover:underline">
                          View Details &rarr;
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Job Detailed Preview (Right) */}
            <div className="lg:col-span-7">
              {selectedJob ? (
                <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 sticky top-28 space-y-6">
                  {/* Note above the role in detail preview */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-amber-400/10 to-transparent border border-amber-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 font-bold text-amber-300">
                      <span className="w-7 h-7 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </span>
                      <span>Send your resume to company email</span>
                    </div>
                    <a
                      href={`mailto:Startuptechsolution.in@gmail.com?subject=Resume Application for ${encodeURIComponent(selectedJob.title)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 font-semibold text-xs border border-amber-400/40 transition-colors self-start sm:self-auto"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Startuptechsolution.in@gmail.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
                    <div>
                      <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                        {selectedJob.department}
                      </span>
                      <h3 className="text-2xl font-heading font-bold text-white mt-1">
                        {selectedJob.title}
                      </h3>
                      <div className="flex items-center gap-4 text-xs text-slate-400 mt-2">
                        <span>{selectedJob.location}</span>
                        <span>·</span>
                        <span>{selectedJob.job_type}</span>
                        <span>·</span>
                        <span>{selectedJob.experience_level}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenApply(selectedJob)}
                      className="px-6 py-2.5 rounded-lg bg-gold-gradient text-slate-950 font-bold text-xs uppercase tracking-wider hover:opacity-90 transition-opacity self-start cursor-pointer shadow-lg shadow-amber-500/20 shrink-0"
                    >
                      Apply Now
                    </button>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-2">
                      About the Role
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {selectedJob.description}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-3">
                      Key Responsibilities
                    </h4>
                    <div className="space-y-2">
                      {selectedJob.responsibilities.map((resp, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{resp}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs uppercase font-bold text-slate-400 tracking-wider mb-3">
                      Required Qualifications & Skills
                    </h4>
                    <div className="space-y-2">
                      {selectedJob.requirements.map((req, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                          <span>{req}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs text-slate-400">
                      Compensation: <strong className="text-white">{selectedJob.salary_range}</strong>
                    </span>
                    <button
                      onClick={() => handleOpenApply(selectedJob)}
                      className="text-xs font-semibold text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Submit Application</span>
                      <Send className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </section>

      {/* Application Modal */}
      {modalOpen && applyJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-xl bg-[#0B0F19] border border-amber-400/30 rounded-2xl shadow-2xl p-6 sm:p-8 text-slate-100 my-8">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Note required when opening Apply Now: Send your resume to company email */}
            <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-amber-500/25 via-amber-500/15 to-transparent border border-amber-400/40 text-amber-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-sm sm:text-base text-white">
                      Send your resume to company email
                    </h4>
                    <p className="text-xs text-amber-300/90 mt-0.5">
                      Company Email: <a href="mailto:Startuptechsolution.in@gmail.com" className="text-amber-200 font-mono font-bold underline">Startuptechsolution.in@gmail.com</a>
                    </p>
                  </div>
                </div>
                <a
                  href={`mailto:Startuptechsolution.in@gmail.com?subject=Resume Application for ${encodeURIComponent(applyJob.title)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-300 font-semibold text-xs transition-colors shrink-0 self-start sm:self-center"
                >
                  <span>Open Email</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="mb-5">
              <h3 className="font-heading font-bold text-xl text-white">
                Apply for {applyJob.title}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Department: {applyJob.department} · {applyJob.location}
              </p>
            </div>

            {applyStatus?.success ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-bold text-white">Application & Resume Sent!</h4>
                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  {applyStatus.message}
                </p>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 max-w-md mx-auto text-xs text-slate-400">
                  A copy of your submission has been forwarded to{' '}
                  <strong className="text-amber-400">Startuptechsolution.in@gmail.com</strong>.
                  Our talent acquisition team will reach out via email/phone shortly.
                </div>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button
                    onClick={() => setModalOpen(false)}
                    className="px-6 py-2.5 rounded-lg bg-gold-gradient text-slate-950 font-semibold text-xs cursor-pointer shadow-lg"
                  >
                    Done
                  </button>
                  <a
                    href={`mailto:Startuptechsolution.in@gmail.com?subject=Follow-up: Application for ${encodeURIComponent(applyJob.title)}`}
                    className="px-4 py-2.5 rounded-lg border border-white/20 text-xs text-slate-300 hover:text-white hover:bg-white/5 flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                    <span>Send Direct Email</span>
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                {applyStatus && !applyStatus.success && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{applyStatus.message}</span>
                  </div>
                )}

                {/* Drop Resume Box: Automatically sends resume to company email on drop / submit */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Drop Your Resume (PDF, DOC, DOCX)</span>
                    <span className="text-[11px] text-amber-400 font-normal">
                      Automatically sent to Startuptechsolution.in@gmail.com
                    </span>
                  </label>
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                      isDragging
                        ? 'border-amber-400 bg-amber-400/15 scale-[1.01]'
                        : resumeFile
                        ? 'border-emerald-500/60 bg-emerald-500/10'
                        : 'border-white/20 bg-white/5 hover:border-amber-400/50 hover:bg-white/[0.08]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.rtf,.txt"
                      onChange={handleFileInputChange}
                      className="hidden"
                    />

                    {resumeFile ? (
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                              <span>{resumeFile.name}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
                                {resumeFile.size}
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-300/90 mt-0.5 flex items-center gap-1">
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>Resume attached! Ready to send to Startuptechsolution.in@gmail.com</span>
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setResumeFile(null);
                          }}
                          className="px-2.5 py-1 text-xs rounded bg-white/10 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="w-11 h-11 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 flex items-center justify-center mx-auto">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white">
                          Drop resume file here, or <span className="text-amber-400 underline">browse</span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Drop your resume to automatically dispatch to company email (PDF, DOCX up to 10MB)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Your legal name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="you@email.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      LinkedIn URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://linkedin.com/in/username"
                      value={formData.linkedin}
                      onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      GitHub / Portfolio URL
                    </label>
                    <input
                      type="url"
                      placeholder="https://github.com/username"
                      value={formData.portfolio}
                      onChange={(e) => setFormData({ ...formData, portfolio: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Cover Note & Candidate Highlights
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Summarize your experience, tech stack expertise, and why you wish to join Startup Tech Solutions..."
                    value={formData.resume_note}
                    onChange={(e) => setFormData({ ...formData, resume_note: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-400 resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-lg bg-gold-gradient text-slate-950 font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {submitting
                        ? 'Sending to Company...'
                        : resumeFile
                        ? 'Submit & Send Resume to Company Email'
                        : 'Submit Application to Company Email'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

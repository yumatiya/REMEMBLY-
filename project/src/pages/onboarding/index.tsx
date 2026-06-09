import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Brain, Loader2, ArrowRight, SkipForward } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';

const stepSchema = z.object({
  answer: z.string().min(1, 'This field is required').min(3, 'Please provide more details'),
});

type StepFormData = z.infer<typeof stepSchema>;

const steps = [
  {
    id: 1,
    title: "What's your name?",
    description: "Help us personalize your experience",
    placeholder: 'Enter your name',
    category: 'fact',
  },
  {
    id: 2,
    title: 'What do you do for work?',
    description: 'Tell us about your profession or role',
    placeholder: 'e.g., Product Designer at Acme Inc.',
    category: 'project',
  },
  {
    id: 3,
    title: "What's one goal you're working toward?",
    description: 'Share a goal or ambition with us',
    placeholder: 'e.g., Learn machine learning',
    category: 'goal',
  },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSkipping, setIsSkipping] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Onboarding - Remembly';

    // Get current user
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUserId(data.user.id);
      } else {
        navigate('/signin');
      }
    };

    getUser();
  }, [navigate]);

  const form = useForm<StepFormData>({
    resolver: zodResolver(stepSchema),
    defaultValues: {
      answer: '',
    },
  });

  const handleStepSubmit = async (data: StepFormData) => {
    if (!userId) return;

    setIsLoading(true);
    try {
      const step = steps[currentStep];

      // Save as memory
      const { error } = await supabase.from('memories').insert([
        {
          user_id: userId,
          content: data.answer,
          category: step.category,
          importance: 3,
          tags: [],
        },
      ]);

      if (error) {
        toast.error('Failed to save memory');
        setIsLoading(false);
        return;
      }

      // Move to next step or finish
      if (currentStep < steps.length - 1) {
        setCurrentStep(currentStep + 1);
        form.reset();
      } else {
        // Onboarding complete
        toast.success("You're all set!");
        navigate('/chat');
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = async () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      form.reset();
    } else {
      setIsSkipping(true);
      try {
        // Move directly to chat
        navigate('/chat');
      } catch (error) {
        toast.error('An error occurred.');
      } finally {
        setIsSkipping(false);
      }
    }
  };

  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="p-2 rounded-lg bg-primary/10 glow">
              <Brain className="w-8 h-8 text-primary" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Remembly
            </span>
          </div>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="glass rounded-2xl p-8 border border-white/5"
        >
          {/* Progress Bar */}
          <motion.div
            initial={{ scaleX: 0, transformOrigin: 'left' }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="mb-8"
          >
            <div className="h-1 bg-secondary rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
              />
            </div>
          </motion.div>

          {/* Step Number */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.3 }}
            className="text-sm text-muted-foreground mb-4"
          >
            Step {currentStep + 1} of {steps.length}
          </motion.div>

          {/* Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="mb-6"
            >
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {step.title}
              </h1>
              <p className="text-muted-foreground">{step.description}</p>
            </motion.div>
          </AnimatePresence>

          {/* Form */}
          <motion.form
            key={`form-${currentStep}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.3 }}
            onSubmit={form.handleSubmit(handleStepSubmit)}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="answer" className="sr-only">
                {step.title}
              </Label>
              <Input
                id="answer"
                type="text"
                placeholder={step.placeholder}
                className="text-lg h-12"
                {...form.register('answer')}
                disabled={isLoading}
                autoFocus
              />
              {form.formState.errors.answer && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-destructive"
                >
                  {form.formState.errors.answer.message}
                </motion.p>
              )}
            </div>

            {/* Buttons */}
            <div className="flex gap-3 mt-6">
              <Button
                type="button"
                variant="ghost"
                className="flex-1"
                onClick={handleSkip}
                disabled={isLoading || isSkipping}
              >
                {currentStep === steps.length - 1 ? 'Skip' : 'Skip'}
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-primary hover:bg-primary/90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : currentStep === steps.length - 1 ? (
                  <>
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </motion.form>

          {/* Step Dots */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.3 }}
            className="flex justify-center gap-2 mt-8"
          >
            {steps.map((_, index) => (
              <motion.div
                key={index}
                className={`h-2 rounded-full transition-all ${
                  index === currentStep
                    ? 'bg-primary w-8'
                    : index < currentStep
                      ? 'bg-primary/50 w-2'
                      : 'bg-muted w-2'
                }`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              />
            ))}
          </motion.div>
        </motion.div>

        {/* Final Step Completion Message */}
        {currentStep === steps.length && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mt-8"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="mb-4"
            >
              <Brain className="w-16 h-16 text-primary mx-auto" />
            </motion.div>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              You're all set!
            </h2>
            <p className="text-muted-foreground">
              Start chatting with Remembly and let us remember what matters to
              you.
            </p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

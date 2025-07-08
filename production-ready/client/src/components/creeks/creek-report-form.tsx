import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription 
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useSubmitCreekReport } from '@/hooks/use-creek-reports';
import { useToast } from '@/hooks/use-toast';
import { SubmitReportData } from '@/hooks/use-creek-reports';
import { Camera, Image, Upload, Loader2, X } from 'lucide-react';

interface CreekReportFormProps {
  creekId: number;
  onSuccess?: () => void;
}

const CreekReportForm = ({ creekId, onSuccess }: CreekReportFormProps) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCapturingLocation, setIsCapturingLocation] = useState(false);
  const [locationData, setLocationData] = useState<{latitude?: string, longitude?: string} | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { toast } = useToast();
  const submitReport = useSubmitCreekReport();

  const form = useForm<SubmitReportData>({
    defaultValues: {
      creekId,
      waterLevel: 'normal',
      waterClarity: 'clear',
      flowRate: 'moderate',
      debris: 'none',
      fishActivity: undefined,
      wildlifePresence: undefined,
      pollutionObserved: undefined,
      notes: '',
      locationData: undefined
    },
  });
  
  // Map location data to form
  useEffect(() => {
    if (locationData) {
      form.setValue('locationData', locationData);
    }
  }, [locationData, form]);

  const handleCaptureLocation = () => {
    setIsCapturingLocation(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLocationData = {
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString()
          };
          setLocationData(newLocationData);
          setIsCapturingLocation(false);
          toast({
            title: 'Location captured',
            description: `Latitude: ${newLocationData.latitude}, Longitude: ${newLocationData.longitude}`,
          });
        },
        (error) => {
          setIsCapturingLocation(false);
          toast({
            title: 'Location error',
            description: `Could not capture location: ${error.message}`,
            variant: 'destructive',
          });
        }
      );
    } else {
      setIsCapturingLocation(false);
      toast({
        title: 'Location not supported',
        description: 'Your browser does not support geolocation',
        variant: 'destructive',
      });
    }
  };

  const handleClearLocation = () => {
    setLocationData(null);
    form.setValue('locationData', undefined);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onSubmit = async () => {
    const formValues = form.getValues();
    
    // Validate required fields
    if (!imageFile) {
      toast({
        title: 'Missing image',
        description: 'Please upload an image of the creek',
        variant: 'destructive',
      });
      return;
    }
    
    try {
      // Use FormData to handle file upload
      const formData = new FormData();
      formData.append('creekId', creekId.toString());
      formData.append('waterLevel', formValues.waterLevel);
      formData.append('waterClarity', formValues.waterClarity);
      formData.append('flowRate', formValues.flowRate);
      formData.append('debris', formValues.debris);
      
      if (formValues.fishActivity) {
        formData.append('fishActivity', formValues.fishActivity);
      }
      if (formValues.wildlifePresence) {
        formData.append('wildlifePresence', formValues.wildlifePresence);
      }
      if (formValues.pollutionObserved) {
        formData.append('pollutionObserved', formValues.pollutionObserved);
      }
      if (formValues.notes) {
        formData.append('notes', formValues.notes);
      }
      if (locationData) {
        formData.append('locationData', JSON.stringify(locationData));
      }
      
      // Append the image file
      formData.append('image', imageFile);
      
      // Submit the form
      await submitReport.mutateAsync(formData);
      
      // Clear form
      setImagePreview(null);
      setImageFile(null);
      setLocationData(null);
      form.reset();
      
      // Show success message
      toast({
        title: 'Report submitted!',
        description: 'Your creek report has been submitted for review.',
      });
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      toast({
        title: 'Submission failed',
        description: error instanceof Error ? error.message : 'Failed to submit creek report',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Image upload section */}
          <div className="space-y-2">
            <FormLabel>Creek Photo</FormLabel>
            <input 
              type="file" 
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp,image/jpg"
              onChange={handleFileChange}
              className="hidden"
            />
            
            {imagePreview ? (
              <div className="relative">
                <img 
                  src={imagePreview} 
                  alt="Creek Preview"
                  className="w-full h-48 object-cover rounded-md"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                  onClick={clearImage}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div 
                className="border-2 border-dashed rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={triggerFileInput}
              >
                <Camera className="h-10 w-10 mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Click to upload a creek photo</p>
                <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP up to 5MB</p>
              </div>
            )}
            <FormDescription>
              This photo helps verify conditions and earns you Bass Coins
            </FormDescription>
          </div>
          
          {/* Required condition fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="waterLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Water Level</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select water level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="very_low">Very Low</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="very_high">Very High</SelectItem>
                      <SelectItem value="flooding">Flooding</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="waterClarity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Water Clarity</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select water clarity" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="crystal_clear">Crystal Clear</SelectItem>
                      <SelectItem value="clear">Clear</SelectItem>
                      <SelectItem value="slightly_murky">Slightly Murky</SelectItem>
                      <SelectItem value="murky">Murky</SelectItem>
                      <SelectItem value="very_murky">Very Murky</SelectItem>
                      <SelectItem value="opaque">Opaque</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="flowRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Flow Rate</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select flow rate" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="stagnant">Stagnant</SelectItem>
                      <SelectItem value="very_slow">Very Slow</SelectItem>
                      <SelectItem value="slow">Slow</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="fast">Fast</SelectItem>
                      <SelectItem value="very_fast">Very Fast</SelectItem>
                      <SelectItem value="rapid">Rapid</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="debris"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Debris Level</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select debris level" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="minimal">Minimal</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="significant">Significant</SelectItem>
                      <SelectItem value="heavy">Heavy</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          {/* Optional condition fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="fishActivity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fish Activity (Optional)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select fish activity" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="jumping">Jumping</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="wildlifePresence"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wildlife (Optional)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select wildlife presence" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="birds">Birds</SelectItem>
                      <SelectItem value="small_mammals">Small Mammals</SelectItem>
                      <SelectItem value="large_mammals">Large Mammals</SelectItem>
                      <SelectItem value="reptiles">Reptiles</SelectItem>
                      <SelectItem value="multiple">Multiple Types</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="pollutionObserved"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pollution (Optional)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select pollution observed" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="trash">Trash</SelectItem>
                      <SelectItem value="chemical">Chemical</SelectItem>
                      <SelectItem value="algae_bloom">Algae Bloom</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          {/* Notes field */}
          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Notes (Optional)</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="Add any additional observations or details about the creek conditions..."
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* Location capture section */}
          <div className="space-y-2">
            <FormLabel>Location (Optional)</FormLabel>
            {locationData ? (
              <Card>
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm">
                        <span className="font-medium">Latitude:</span> {locationData.latitude}
                      </p>
                      <p className="text-sm">
                        <span className="font-medium">Longitude:</span> {locationData.longitude}
                      </p>
                    </div>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      onClick={handleClearLocation}
                      size="sm"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Clear
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleCaptureLocation}
                disabled={isCapturingLocation}
              >
                {isCapturingLocation ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Capturing Location...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Capture Current Location
                  </>
                )}
              </Button>
            )}
            <FormDescription>
              Adding your location helps verify your report accuracy
            </FormDescription>
          </div>
          
          {/* Submit button */}
          <Button 
            type="submit" 
            className="w-full"
            disabled={submitReport.isPending || !imageFile}
          >
            {submitReport.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting Report...
              </>
            ) : (
              'Submit Creek Report'
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default CreekReportForm;
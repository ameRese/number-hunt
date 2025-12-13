from PIL import Image
import os

input_path = "/home/ubuntu/attention_rehab_game/client/public/pwa-icon-512.png"
output_path_192 = "/home/ubuntu/attention_rehab_game/client/public/pwa-icon-192.png"
output_path_maskable_512 = "/home/ubuntu/attention_rehab_game/client/public/maskable-icon-512.png"
output_path_maskable_192 = "/home/ubuntu/attention_rehab_game/client/public/maskable-icon-192.png"

try:
    img = Image.open(input_path)
    
    # 192x192
    img_192 = img.resize((192, 192), Image.Resampling.LANCZOS)
    img_192.save(output_path_192)
    print(f"Created {output_path_192}")

    # Maskable icons (usually require some padding, but for now we'll just copy/resize as base)
    # In a real scenario, we might want to add padding to ensure safe area.
    # For simplicity, we'll use the same image as maskable for now, assuming the design is centered.
    img.save(output_path_maskable_512)
    print(f"Created {output_path_maskable_512}")
    
    img_192.save(output_path_maskable_192)
    print(f"Created {output_path_maskable_192}")

except Exception as e:
    print(f"Error: {e}")

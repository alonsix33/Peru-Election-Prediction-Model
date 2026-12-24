"""Rutas del laboratorio. JMC: carpeta con los dos repos públicos de jmcastagnetto (datos ONPE 2021)."""
import os
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
JMC=os.environ.get('JMC_DIR','/home/user/jmcastagnetto')
